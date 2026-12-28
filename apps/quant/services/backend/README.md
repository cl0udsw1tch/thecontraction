# Backend

Python service that runs options-strategy backtests and paper trading, and owns the database. FastAPI on Python 3.12+, typed with mypy `--strict`.

The design goal is **extension**. Every piece of infrastructure (database, file storage, authentication, market-data and broker vendors) is a **plugin**. Supporting a new database, storage service or vendor means adding a package, not editing the code that uses it.

- [Quick start](#quick-start)
- [Layout](#layout)
- [How plugins work](#how-plugins-work)
- [Feature modules](#feature-modules)
- [Rules the structure enforces](#rules-the-structure-enforces)
- [Trading rules](#trading-rules)
- [Extending](#extending)
- [Configuration](#configuration)
- [Checks](#checks)
- [Known gaps](#known-gaps)

## Quick start

```sh
cd services/backend
python3 -m venv .venv
.venv/bin/pip install -e . --group dev
cp .env.example .env                       # then fill in DATABASE_URL and AWS__* (see Configuration)
.venv/bin/alembic upgrade head             # creates tables and the configuration row
.venv/bin/bayes-broker-register-user you@example.com "Your Name"
.venv/bin/bayes-broker-import-papers ../../papers --archive    # optional: the paper library (apps/quant/papers/)
.venv/bin/uvicorn main:create_app --factory --reload
```

The API runs at <http://localhost:8000>, with interactive docs at `/docs`. With the `dev_header` auth plugin, requests identify the user with an `X-User-Id` header.

## Layout

```
src/
├── main.py                 App factory: builds each component from its manager
├── container.py            Application-lifetime dependencies, and ContainerDep for FastAPI
├── settings.py             Core settings: which plugin backs each component
├── plugins.py              The shared plugin mechanism (Plugin, discover, select)
├── environment.py          Locates backend/.env independent of the working directory
├── errors.py               App-wide error families
├── http_errors.py          Maps error families to HTTP statuses
├── core/                   The domain vocabulary; depends on nothing else, uploaded to QuantConnect
│   ├── market.py           OptionContract, OptionQuote, OptionChain, Greeks, ContractObservation
│   └── orders.py           Leg, ComboOrder, Trade
│
└── modules/                Components and features; a namespace package (no __init__.py)
    ├── db/                     ── Database component ─────────────────────────────
    │   ├── interface.py        Database, Transaction, TransactionScope, scope() (the contract)
    │   ├── manager.py          create_database(): discovers plugins, builds the selected one
    │   └── postgres/           Plugin: SQLAlchemy 2 + asyncpg
    │       ├── plugin.py       PLUGIN declaration
    │       ├── settings.py     DATABASE_URL
    │       ├── database.py     PostgresDatabase: connection pool, transactions
    │       ├── transaction.py  PostgresTransaction, session_of()
    │       ├── schema.py       Shared MetaData, mapper registry, column helpers, load_feature_tables()
    │       └── migrations/     Alembic
    │
    ├── storage/                ── Object storage component (market data, archived documents) ───
    │   ├── interface.py        ObjectStore
    │   ├── manager.py          create_store()
    │   ├── s3/                 Plugin: Amazon S3 (+ the account-guarded bayes-broker-aws CLI)
    │   └── local/              Plugin: a local directory
    │
    ├── auth/                   ── Authentication component ───────────────────────
    │   ├── interface.py        Authenticator
    │   ├── manager.py          create_authenticator()
    │   └── dev_header/         Plugin: trusts X-User-Id (development only)
    │
    ├── vendors/                ── Vendor component ───────────────────────────────
    │   ├── interface.py        BacktestEngine, PaperTradingEngine, MarketData, HistorySource, VendorPlugin
    │   ├── manager.py          VendorManager: vendor key → engine / history source
    │   ├── types.py, errors.py Shared value types and errors
    │   ├── quantconnect/       Plugin: backtests in QuantConnect's cloud
    │   ├── options_dataset_hist/  Plugin: daily SPY chains and history (Parquet in the object store)
    │   ├── mock/               Plugin: deterministic synthetic market for any ticker (history)
    │   └── alpaca/, databento/, thetadata/, …   Planned plugins (declared, not built)
    │
    ├── pricing/                ── Option pricing component ───────────────────────
    │   ├── interface.py        OptionPricer (price, greeks, implied volatility)
    │   ├── manager.py          create_pricer(key): algorithms select a pricer in their config
    │   └── black_scholes/      Plugin: Black-Scholes-Merton with dividend yield
    │
    ├── inference/              Gaussian state-space inference: Kalman / extended Kalman filtering
    ├── engine/                 Local backtest engine (BacktestSimulation, LocalBacktestEngine)
    ├── algorithms/             Trading algorithms + config fingerprint
    │   ├── iron_condor.py      Rules-based options combo
    │   └── kalman/             Kalman filters: shared settings, model and base; windowed and running variants
    │
    ├── users/  configuration/  backtesting/  paper_trading/  health/  watchlist/   ── Feature modules
    ├── papers/                 The paper library (categories, tags, summaries) imported from the repo's papers/ folder; archived PDFs in the object store
    ├── models/                 Trained model files in the object store, with format plugins (formats/) and provenance in Postgres
    ├── market/                 Historical series for charts: bars, contracts, contract history
    ├── analysis/               Runs a Bayesian algorithm over history for the algorithm page
    └── algorithm_catalog/      Algorithm discovery, parameter validation, fingerprints
```

## How plugins work

Each extensible component follows the same three-part shape:

| Part | Role |
| --- | --- |
| `<component>/interface.py` | The contract: a `Protocol` the rest of the app depends on, plus the component's plugin type (e.g. `StoragePlugin`). |
| `<component>/manager.py` | Discovers the component's plugins and builds the one selected in settings. |
| `<component>/<plugin>/` | One implementation, a package that exposes a module-level `PLUGIN`. |

`plugins.discover(package, PluginType)` imports each subpackage of a component and collects its `PLUGIN`. A plugin is a typed, frozen dataclass with a `key`, a `name` and factories. Discovery rejects malformed plugins and duplicate keys. Dropping a new package into the component's folder registers it; there's no central list to edit.

**Each plugin owns its settings.** It reads its own environment variables (e.g. `DATABASE_URL`, `AWS__*`, `QUANTCONNECT__*`) through its own settings class, and raises `ConfigurationError` with a clear message when they're missing. Core settings only choose which plugin backs each component.

| Component | Contract | Selected by | Plugins |
| --- | --- | --- | --- |
| Database | `db.interface.Database` | `DATABASE_BACKEND` | `postgres` |
| Storage | `storage.interface.ObjectStore` | `STORAGE_BACKEND` | `s3`, `local` |
| Auth | `auth.interface.Authenticator` | `AUTH_BACKEND` | `dev_header` |
| Vendors | `vendors.interface` ports | The app's configuration (database), per capability; history sources per request | `quantconnect`, `options_dataset_hist`, `mock`; planned: `alpaca`, `alpha_vantage`, `cutemarkets`, `databento`, `dolthub`, `interactive_brokers`, `massive`, `orats`, `tastytrade`, `thetadata`, `tradier` |
| Pricing | `pricing.interface.OptionPricer` | The algorithm's configuration (`pricing.model`) | `black_scholes` |

**Vendors** declare capabilities rather than implementing one interface:

- **`backtest_engine`:** the vendor runs backtests itself (QuantConnect).
- **`market_data`:** the vendor supplies chains, and backtests run on the local engine. A data vendor can be a plain module: a `Coverage` value plus an async generator function `feed(request) -> AsyncIterator[ChainSnapshot]`.
- **`paper_trading_engine`:** the vendor deploys algorithms against a paper account.
- **`history`:** the vendor serves historical series (underlying bars, listed contracts, a contract's history) for charts and analysis.
- **`planned`:** capabilities a vendor will offer but doesn't yet. They're listed in the UI and rejected if selected.

Vendor keys are stored as plain strings, so adding a vendor needs no database migration.

## Feature modules

`users`, `configuration`, `backtesting`, `paper_trading`, `health`, `watchlist`, `papers` and `models` share one anatomy:

| File | Holds |
| --- | --- |
| `models.py` | Domain entities as plain dataclasses, with their state transitions (e.g. `BacktestRun.mark_running`). No storage code. |
| `repository.py` | The repository **interface** (`Protocol`) this feature needs from any database. |
| `postgres.py` | Its Postgres tables, the imperative mapping of its entities, and its repository implementation, built on an open transaction by `repository(transaction)`. The only place its queries live. |
| `service.py` | The feature's behaviour. Reaches storage only through a `TransactionScope` of its own repository, and vendors only through `VendorManager`. Other features are reached through their services. |
| `dependencies.py` | Its FastAPI dependencies: builds the service from the container (`<Name>ServiceDep`). `users` also provides `CurrentUser`. |
| `schemas.py` | Pydantic request and response models. |
| `router.py` | FastAPI routes. Thin: validate, call the service, serialize. |
| `errors.py` | The feature's errors, subclassing `errors.AppError` families. |

The database plugin provides only connections and transactions. Each feature maps its own entities (SQLAlchemy imperative mapping, so entities never import SQLAlchemy) onto tables that join the shared `MetaData` in `db/postgres/schema.py`, which Alembic migrations are generated from. `db` imports no feature, so a feature can move to another service along with its data access.

## Rules the structure enforces

- **Database queries live only in a feature's `postgres.py`.** A service gets its own repository through a `TransactionScope`: one transaction per `async with`, committed on success and rolled back on error. A service never touches another feature's repository; it calls that feature's service.
- **External calls live only in plugin packages** (`vendors/<vendor>/`, `storage/<store>/`) and `papers/download.py`. The rest of the app depends on the interfaces.
- **No transaction stays open across a vendor call.** Backtests and paper deployments run as background tasks, taking short transactions between vendor calls.
- **Concurrency-sensitive writes rely on the database**, not check-then-act. Email uniqueness is a unique index; a paper session's stop is claimed under a row lock (`RUNNING → STOPPING`) before the broker call.
- **Algorithms never import a vendor SDK.** They use `AlgorithmContext`, and each engine adapts its runtime to it. `algorithms/`, and what they import (`core/`, `inference/`, `pricing/`, `plugins.py`), use only the stdlib and numpy and stay Python 3.11-compatible, because they're uploaded into QuantConnect's runtime.

## Trading rules

These are enforced in the shared algorithm template (`algorithms/base.py`) and the local engine (`engine/`):

- **Positions trade premiums.** Algorithms buy and sell option contracts, and short legs (selling to open) are allowed.
- **Short legs are always cash-covered.** Each trade reserves its worst-case payout at expiry as collateral (`engine/margin.py`): a spread's width, a cash-secured put's strike. Unbounded-risk orders such as naked short calls are rejected. Entries beyond buying power are skipped.
- **Nothing is held through expiry, and nothing is ever exercised.** Every trade is closed at market on its expiry day, whatever the strategy's own rules say. If it can't be closed because quotes are missing, it's settled without exercising: long legs lapse worthless, and short legs are assigned at intrinsic value (a counterparty's exercise can't be refused). This is logged.
- **Fills cross the spread by default** (buy at the ask, sell at the bid), plus a per-contract commission.

`algorithms/` holds the test algorithms. The **iron condor** is a rules-based options combo. The **Kalman filters** (`algorithms/kalman/`) are Bayesian models of one contract's premium: joint with the underlying and IV when the data has them, priced through the pricing component, and trading their forecast MAP against the current premium. They share their configuration, state-space model and plumbing, and differ in how the posterior reaches each tick:

- **Kalman filter** (`kalman_filter`, `windowed.py`) refits the prior on the window before each tick, so each decision rests on a fresh prior and a single step of filtering.
- **Running Kalman filter** (`running_kalman_filter`, `running.py`) fits the prior once and carries the posterior from bar to bar, optionally refitting Q and R on a trailing window every N bars without resetting the state. Analysis and trading feed bars through the same stepper, so the signals the analysis shows are the ones a backtest trades.

New algorithms register in `algorithms/__init__.py` (`ALGORITHMS`), and the API picks them up automatically, including a JSON schema for their parameters.

**Configured algorithms.** An algorithm plus its entire configuration is a fixed algorithm, identified by a **fingerprint**: a SHA-256 over the algorithm's key and version and the canonical JSON of the configuration (`algorithms/fingerprint.py`). Change any setting and the fingerprint changes. A configured algorithm will become an immutable record once committed from the (planned) creation page.

## Extending

### Add a database (e.g. `db/mongodb/`)

1. Create `db/mongodb/` with a `plugin.py` defining `PLUGIN = DatabasePlugin(key="mongodb", name=..., factory=...)`, and an `__init__.py` that re-exports `PLUGIN`.
2. Implement `db.interface.Database`: connections and transactions.
3. Implement each feature's `repository.py` interface next to it (e.g. `<feature>/mongodb.py`), and wire it in the feature's `dependencies.py`. Honour each documented guarantee, e.g. `UserRepository.add` must reject duplicate emails, and `PaperTradingRepository.get_for_update` must serialize concurrent stops.
4. Seed the single configuration row on setup, and own your schema or migration tooling inside the plugin.
5. Read your settings in your own settings class, then select it with `DATABASE_BACKEND=mongodb`.

### Add object storage (e.g. `storage/r2/` for Cloudflare R2)

Implement `ObjectStore`: `location(key)` returns a path DuckDB can read, `configure(connection)` registers whatever DuckDB needs to read it (for R2, the S3 secret with R2's endpoint), and `read(key)`/`write(key, data, content_type)` move whole objects such as archived papers (raise `StoredObjectNotFoundError` for a missing key). Then expose `PLUGIN = StoragePlugin(...)` and select it with `STORAGE_BACKEND=r2`. Data vendors keep working unchanged, because they only ask the store for locations.

### Add an auth provider (e.g. `auth/supabase/`)

Implement `Authenticator.authenticate(headers)`, e.g. by verifying a Supabase JWT and returning the user id. Expose `PLUGIN = AuthPlugin(...)` and select it with `AUTH_BACKEND=supabase`. No route changes.

### Add or build a vendor (e.g. `vendors/databento/`)

- **Data vendor:** write a `feed(request)` async generator and a `Coverage` (tickers, date span, interval, quotes vs trades, intraday windows), then set `market_data=` on the plugin to a factory returning `MarketData(...)`. Backtests then run on the local engine. Bind credentials or the object store with `functools.partial`. `options_dataset_hist/` is the reference implementation.
- **Engine vendor** (runs backtests itself, like `quantconnect/`) or **paper broker:** implement `BacktestEngine` or `PaperTradingEngine` from `vendors/interface.py` and set the matching factory.
- **Building a planned vendor:** replace its `planned` entry with the real factory. It then becomes selectable in the configuration API.

### Add a feature module

Create `<feature>/` with the anatomy above, add an Alembic migration for its tables, then include its router in `main.py`.

### Add an algorithm

Subclass `algorithms.base.Algorithm` with a frozen `parameters_type` dataclass, then implement `universe`, `build_entry` and `should_exit`. Register it in `ALGORITHMS`. Stdlib only.

## Configuration

All settings come from `backend/.env`, read by absolute path. Credentials live only there: never in `~/.aws` or other global config, which on a shared machine may belong to another account. `.env.example` lists every variable.

| Variable | Read by | Purpose |
| --- | --- | --- |
| `DATABASE_BACKEND`, `STORAGE_BACKEND`, `AUTH_BACKEND` | core `Settings` | Which plugin backs each component |
| `ENGINE_POLL_SECONDS` | core `Settings` | Status poll interval for running backtests |
| `DATABASE_URL` | `db/postgres` | `postgresql+asyncpg://…` |
| `AWS__ACCOUNT_ID`, `AWS__ACCESS_KEY_ID`, `AWS__SECRET_ACCESS_KEY`, `AWS__REGION`, `AWS__BUCKET` | `storage/s3` | The project's own AWS account; see [docs/aws.md](../docs/aws.md) |
| `LOCAL_STORAGE__ROOT` | `storage/local` | Directory for market-data files and archived papers (`papers/`) |
| `QUANTCONNECT__USER_ID`, `QUANTCONNECT__API_TOKEN`, `QUANTCONNECT__ORGANIZATION_ID` | `vendors/quantconnect` | API access (Researcher tier) |

Run AWS CLI commands through `.venv/bin/bayes-broker-aws …`. It refuses to run unless the credentials belong to `AWS__ACCOUNT_ID`.

## Checks

```sh
.venv/bin/ruff check src && .venv/bin/ruff format --check src
.venv/bin/mypy                      # strict
.venv/bin/alembic check             # models vs. migrated schema
```

## Known gaps

- QuantConnect's API needs the paid Researcher tier, so `vendors/quantconnect` hasn't run against the live API; its response models follow the docs.
- Background runs are in-process (`BackgroundTasks`): a restart strands runs in `queued`/`running`. A job queue is the fix once that matters.
- The local engine fills orders against the snapshot that triggered them and runs inside the API process. Long intraday replays should move to a worker.
- `dev_header` auth trusts the caller. Replace it with a real auth plugin before exposing the API.
