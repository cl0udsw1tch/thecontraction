# API

Python HTTP API for quant: strategies, market history, the paper library, and queueing backtests and trading jobs, which the [backtest worker](../backtest_worker/README.md) and the [trading worker](../trading_worker/README.md) run. Owns the database schema. FastAPI on Python 3.12+, typed with mypy `--strict`.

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

The quant Python code is one [uv](https://docs.astral.sh/uv/) workspace (`apps/quant/pyproject.toml`): the shared packages in `apps/quant/packages/` and this service, with one lockfile and one virtualenv (`apps/quant/.venv`).

```sh
cd services/api
uv sync --all-packages                     # creates ../../.venv with every package, editable
cp .env.example .env                       # then fill in DATABASE_URL and AWS__* (see Configuration)
uv run alembic upgrade head                # creates tables and the configuration row
uv run quant-register-user you@example.com "Your Name"
uv run quant-import-papers ../../papers --archive    # optional: the paper library (apps/quant/papers/)
uv run uvicorn api.main:create_app --factory --reload
```

Backtests queued through the API run once a backtest worker is up: see [services/backtest_worker](../backtest_worker/README.md).

The API runs at <http://localhost:8000>, with interactive docs at `/docs`. With the `dev_header` auth plugin, requests identify the user with an `X-User-Id` header.

## Layout

The API is one service in the workspace; code another service needs lives in a package.

```
apps/quant/
├── pyproject.toml            The uv workspace, plus the shared ruff and mypy configuration
├── packages/                 Libraries shared by the services, one distribution each (quant-<name>)
│   │   ── Uploaded to QuantConnect with every backtest: stdlib + numpy, Python 3.11 ──
│   ├── market_types/         Option market and order types; depends on nothing else
│   │   ├── market.py         OptionContract, OptionQuote, OptionChain, ChainSnapshot, Greeks, ContractObservation
│   │   ├── orders.py         Leg, ComboOrder, Trade
│   │   └── json_types.py     JsonValue, JsonObject (not uploaded)
│   ├── plugin_framework/     The plugin mechanism every component uses: Plugin, discover, select
│   ├── strategies/           Strategy plugins (discover_strategies): interface, analysis, fingerprint
│   │   ├── iron_condor/      Plugin: rules-based options combo
│   │   ├── kalman/           Kalman filter models: shared settings, model and base; windowed and running
│   │   ├── kalman_filter/, running_kalman_filter/   Plugins for the two Kalman variants
│   │   └── registry.py       StrategyRegistry: lookup, parameter validation (pydantic), fingerprints; not uploaded
│   ├── pricing/              ── Option pricing component: OptionPricer, create_pricer(key), black_scholes/ plugin
│   ├── inference/            Statistical models strategies estimate with: Kalman / extended Kalman filtering
│   │   ── Server side ──
│   ├── errors/               App-wide error families, mapped to HTTP statuses by the API (not uploaded)
│   ├── database/             ── Database component ─────────────────────────────
│   │   ├── interface.py      Database, Transaction, TransactionScope, scope() (the contract)
│   │   ├── manager.py        create_database(): discovers plugins, builds the selected one
│   │   ├── queue.py          LeasedWorker: claims job rows under a renewed lease (FOR UPDATE SKIP LOCKED)
│   │   └── postgres/         Plugin: SQLAlchemy 2 + asyncpg (DATABASE_URL); schema.py holds the shared
│   │                         MetaData, mapper registry and column helpers
│   ├── object_store/         ── Object store component (market data, trained models, archived documents) ───
│   │   ├── interface.py      ObjectStore; manager.py: create_store()
│   │   ├── s3/               Plugin: Amazon S3 (+ the account-guarded AWS CLI wrapper)
│   │   └── local/            Plugin: a local directory
│   ├── historical_data/      ── Historical data component: held chains (to replay) and series (charts) ───
│   │   ├── interface.py      ChainSource, HistorySource, HistoricalSourcePlugin
│   │   ├── manager.py        HistoricalSources: key → chain source / history source
│   │   ├── types.py          Coverage, ChainRequest, PriceBar, ContractListing
│   │   ├── options_dataset_hist/  Plugin: daily SPY chains and history (Parquet in the object store)
│   │   ├── mock/             Plugin: deterministic synthetic market for any ticker (history)
│   │   └── databento/, thetadata/, …   Planned plugins (declared, not built)
│   ├── live_data/            ── Live data component: real-time chain streams for live trading ───
│   │   ├── interface.py      ChainStream, ChainSubscription, LiveSourcePlugin; manager.py: LiveSources
│   │   └── alpaca/, databento/, interactive_brokers/, thetadata/   Planned plugins
│   ├── trading_engine/         The loop shared by backtests, paper and live trading: TradingEngine, Venue
│   │                         (SimulatedVenue), Portfolio, margin, execution models, statistics
│   ├── trained_models/       Trained model files in the object store: entity, service, table and
│   │                         repository, format plugins (formats/), git provenance
│   ├── backtest_jobs/        Backtest jobs in the database: entity (with claim and lease), status, results,
│   │                         tables and repository. The API queues them; backtest workers run them
│   └── trading_jobs/      The same for trading jobs (paper or live); the trading worker runs them
└── services/
    ├── web/                  Next.js
    ├── backtest_worker/      Worker: claims backtest jobs, runs them on a backtester, records results
    ├── trading_worker/       Worker: runs trading jobs (paper replays; live, guarded) through a broker
    └── api/                  This service
        ├── migrations/       Alembic: the one migration history for the database every service shares
        └── src/api/
            ├── main.py           App factory: builds each component from its manager
            ├── container.py      Application-lifetime dependencies, and ContainerDep for FastAPI
            ├── settings.py       Core settings: which plugin backs each component
            ├── environment.py    Loads services/api/.env into the environment, whatever the working directory
            ├── tables.py         load_tables(): imports every feature's postgres.py onto the shared MetaData
            ├── http_errors.py    Maps error families to HTTP statuses
            ├── aws_cli.py        quant-aws: the AWS CLI against the project's account
            └── modules/          Components and features; a namespace package (no __init__.py)
                ├── auth/         ── Authentication component: interface, manager, dev_header/ plugin (X-User-Id; development only)
                ├── users/  configuration/  health/  watchlist/   ── Feature modules
                ├── trading_jobs/      Queue paper trading jobs, request stops, read them back (over the trading_jobs package)
                ├── backtests/        Queue runs and read them back (routes, schemas, service over backtest_jobs)
                ├── papers/           The paper library (categories, tags, summaries) imported from the repo's papers/ folder; archived PDFs in the object store
                ├── trained_models/   Routes and CLI for the trained_models package
                ├── market_history/   Historical series for charts: bars, contracts, contract history
                └── strategies/       Strategies for the UI: list, describe, analyse over a contract's history
```

## How plugins work

Each extensible component follows the same three-part shape:

| Part | Role |
| --- | --- |
| `<component>/interface.py` | The contract: a `Protocol` the rest of the app depends on, plus the component's plugin type (e.g. `StoragePlugin`). |
| `<component>/manager.py` | Discovers the component's plugins and builds the one selected in settings. |
| `<component>/<plugin>/` | One implementation, a package that exposes a module-level `PLUGIN`. |

`plugin_framework.discover(package, PluginType)` imports each subpackage of a component and collects its `PLUGIN`. A plugin is a typed, frozen dataclass with a `key`, a `name` and factories. Discovery rejects malformed plugins and duplicate keys. Dropping a new package into the component's folder registers it; there's no central list to edit.

**Each plugin owns its settings.** It reads its own environment variables (e.g. `DATABASE_URL`, `AWS__*`, `QUANTCONNECT__*`) through its own settings class, and raises `ConfigurationError` with a clear message when they're missing. Core settings only choose which plugin backs each component.

| Component | Contract | Selected by | Plugins |
| --- | --- | --- | --- |
| Database | `database.interface.Database` | `DATABASE_BACKEND` | `postgres` |
| Object store | `object_store.interface.ObjectStore` | `STORAGE_BACKEND` | `s3`, `local` |
| Auth | `auth.interface.Authenticator` | `AUTH_BACKEND` | `dev_header` |
| Historical data | `historical_data.interface` (`ChainSource`, `HistorySource`) | Backtests: the run's backtester key; history: per request | `options_dataset_hist`, `mock`; planned: `alpha_vantage`, `cutemarkets`, `databento`, `dolthub`, `massive`, `orats`, `thetadata` |
| Backtesters (backtest worker) | `backtest_worker.modules.backtesters.interface.Backtester` | The run's `backtester`, else the worker's `DEFAULT_BACKTESTER` | `quantconnect`, plus the simulator on any data source with chains |
| Brokers (trading worker) | `trading_worker.modules.brokers.interface.BrokerPlugin` (a `trading_engine.Venue` per account mode) | The trading job's `broker`, else the worker's `DEFAULT_BROKER` | `paper` (simulated); planned: `alpaca`, `interactive_brokers`, `quantconnect`, `tastytrade`, `tradier` |
| Live data (trading worker) | `live_data.interface.ChainStream` | The live trading job's `data_source` | planned: `alpaca`, `databento`, `interactive_brokers`, `thetadata` |
| Pricing | `pricing.interface.OptionPricer` | The strategy's configuration (`pricing.model`) | `black_scholes` |

A vendor (an outside company) appears in each component it supports, with one plugin per component: QuantConnect is a backtester (and a planned broker), Options dataset is a historical data source. A vendor spanning components shares its client between its plugins.

- **Historical data sources** serve `chains` (a `ChainSource`: a `Coverage` plus an async generator `feed(request) -> AsyncIterator[ChainSnapshot]`, replayed by the simulator and by paper trading jobs) and/or `history` (underlying bars, listed contracts, a contract's history for charts and analysis).
- **Live data sources** stream real-time chains to live trading jobs. None is built yet, so the API rejects live trading jobs until one is; it also requires a live job to name its broker.
- **Backtesters** run a backtest themselves. A run's backtester key names a backtester plugin or a historical source with chains, which the simulator replays.
- **Brokers** are accounts the trading worker's orders execute in: a `trading_engine.Venue` for paper and/or live. A broker with neither is planned.
- **`planned`:** what a plugin will offer but doesn't yet. Listed in the UI and rejected if selected.

Vendor keys are stored as plain strings, so adding a vendor needs no database migration.

## Feature modules

`users`, `configuration`, `backtests`, `trading_jobs`, `health`, `watchlist`, `papers` and `trained_models` share one anatomy:

| File | Holds |
| --- | --- |
| `models.py` | Domain entities as plain dataclasses, with their state transitions (e.g. `BacktestRun.mark_running`). No storage code. |
| `repository.py` | The repository **interface** (`Protocol`) this feature needs from any database. |
| `postgres.py` | Its Postgres tables, the imperative mapping of its entities, and its repository implementation, built on an open transaction by `repository(transaction)`. The only place its queries live. |
| `service.py` | The feature's behaviour. Reaches storage only through a `TransactionScope` of its own repository, and vendors only through the plugin component managers (`HistoricalSources` here; `Backtesters` and `Brokers` in the workers). Other features are reached through their services. |
| `dependencies.py` | Its FastAPI dependencies: builds the service from the container (`<Name>ServiceDep`). `users` also provides `CurrentUser`. |
| `schemas.py` | Pydantic request and response models. |
| `router.py` | FastAPI routes. Thin: validate, call the service, serialize. |
| `errors.py` | The feature's errors, subclassing `errors.AppError` families. |

The database plugin provides only connections and transactions. Each feature maps its own entities (SQLAlchemy imperative mapping, so entities never import SQLAlchemy) onto tables that join the shared `MetaData` in `database/postgres/schema.py`, which Alembic migrations are generated from. `database` imports no feature; each service loads the tables it uses (the API's `tables.py`), so a feature can move to another service or package along with its data access, as `trained_models` did.

## Rules the structure enforces

- **Database queries live only in a feature's `postgres.py`.** A service gets its own repository through a `TransactionScope`: one transaction per `async with`, committed on success and rolled back on error. A service never touches another feature's repository; it calls that feature's service.
- **External calls live only in plugin packages** (`historical_data/`, `live_data/`, `backtesters/`, `brokers/`, `object_store/`) and `papers/download.py`. The rest of the app depends on the interfaces.
- **No transaction stays open across a vendor call.** Backtests and trading jobs run in workers (backtests, trading worker), which take short transactions between vendor calls.
- **Concurrency-sensitive writes rely on the database**, not check-then-act. Email uniqueness is a unique index; workers claim runs and trading jobs with `FOR UPDATE SKIP LOCKED`, and a stop request is recorded under the trading job's row lock.
- **Strategies never import a vendor SDK.** They use `StrategyContext`, and each backtester adapts its runtime to it. `strategies`, `pricing`, `inference` and what they import (`market_types` and `plugin_framework`) use only the stdlib and numpy and stay Python 3.11-compatible, because they're uploaded into QuantConnect's runtime.

## Trading rules

These are enforced in the shared strategy template (`strategies/interface.py`) and the trading engine (`packages/trading_engine`), which the backtests simulator and paper trading jobs share:

- **Positions trade premiums.** Strategies buy and sell option contracts, and short legs (selling to open) are allowed.
- **Short legs are always cash-covered.** Each trade reserves its worst-case payout at expiry as collateral (`trading/margin.py`): a spread's width, a cash-secured put's strike. Unbounded-risk orders such as naked short calls are rejected. Entries beyond buying power are skipped.
- **Nothing is held through expiry, and nothing is ever exercised.** Every trade is closed at market on its expiry day, whatever the strategy's own rules say. If it can't be closed because quotes are missing, it's settled without exercising: long legs lapse worthless, and short legs are assigned at intrinsic value (a counterparty's exercise can't be refused). This is logged.
- **Fills cross the spread by default** (buy at the ask, sell at the bid), plus a per-contract commission.

`packages/strategies/` holds the strategies. The **iron condor** is a rules-based options combo. The **Kalman filters** (`strategies/kalman/`) are Bayesian models of one contract's premium: joint with the underlying and IV when the data has them, priced through the pricing component, and trading their forecast MAP against the current premium. They share their configuration, state-space model and plumbing, and differ in how the posterior reaches each tick:

- **Kalman filter** (`kalman_filter`, `windowed.py`) refits the prior on the window before each tick, so each decision rests on a fresh prior and a single step of filtering.
- **Running Kalman filter** (`running_kalman_filter`, `running.py`) fits the prior once and carries the posterior from bar to bar, optionally refitting Q and R on a trailing window every N bars without resetting the state. Analysis and trading feed bars through the same stepper, so the signals the analysis shows are the ones a backtest trades.

A strategy is a plugin: a subpackage of `packages/strategies/src/strategies/` exposing `PLUGIN = strategy_plugin(MyStrategy)`. Backtesters, QuantConnect's runtime and the API discover it automatically, the API including a JSON schema for its parameters.

**Configured strategies.** A strategy plus its entire configuration is a fixed strategy, identified by a **fingerprint**: a SHA-256 over the strategy's key and version and the canonical JSON of the configuration (`strategies/fingerprint.py`). Change any setting and the fingerprint changes. A configured strategy will become an immutable record once committed from the (planned) creation page.

## Extending

### Add a database (e.g. `database/mongodb/`)

1. Create `packages/database/src/database/mongodb/` with a `plugin.py` defining `PLUGIN = DatabasePlugin(key="mongodb", name=..., factory=...)`, and an `__init__.py` that re-exports `PLUGIN`.
2. Implement `database.interface.Database`: connections and transactions.
3. Implement each feature's `repository.py` interface next to it (e.g. `<feature>/mongodb.py`), and wire it in the feature's `dependencies.py`. Honour each documented guarantee, e.g. `UserRepository.add` must reject duplicate emails, and `TradingJobRepository.get_for_update` must serialize concurrent stops.
4. Seed the single configuration row on setup, and own your schema or migration tooling inside the plugin.
5. Read your settings in your own settings class, then select it with `DATABASE_BACKEND=mongodb`.

### Add object storage (e.g. `object_store/r2/` for Cloudflare R2)

Implement `ObjectStore`: `location(key)` returns a path DuckDB can read, `configure(connection)` registers whatever DuckDB needs to read it (for R2, the S3 secret with R2's endpoint), and `read(key)`/`write(key, data, content_type)` move whole objects such as archived papers (raise `StoredObjectNotFoundError` for a missing key). Then expose `PLUGIN = StoragePlugin(...)` and select it with `STORAGE_BACKEND=r2`. Data vendors keep working unchanged, because they only ask the store for locations.

### Add an auth provider (e.g. `auth/supabase/`)

Implement `Authenticator.authenticate(headers)`, e.g. by verifying a Supabase JWT and returning the user id. Expose `PLUGIN = AuthPlugin(...)` and select it with `AUTH_BACKEND=supabase`. No route changes.

### Add or build a vendor (e.g. `historical_data/databento/`)

- **Data source:** write a `feed(request)` async generator and a `Coverage` (tickers, date span, interval, quotes vs trades, intraday windows), then set `chains=` on the plugin to a factory returning `ChainSource(...)`. Backtests then run on the simulator. Bind credentials or the object store with `functools.partial`. `options_dataset_hist/` is the reference implementation.
- **Backtester** (runs backtests itself, like the backtest worker's `backtesters/quantconnect/`): implement `Backtester` and expose a `BacktesterPlugin`. **Broker:** implement `Broker` and set `factory` on its `BrokerPlugin`.
- **Building a planned vendor:** replace its `planned` entry (or missing `factory`) with the real factory. It then becomes selectable in the configuration API.

### Add a feature module

Create `modules/<feature>/` with the anatomy above, add an Alembic migration for its tables, then include its router in `main.py`. `tables.py` picks up its `postgres.py` automatically; a feature living in a package is listed there by name.

### Add a strategy

Subclass `strategies.interface.Strategy` with a frozen `parameters_type` dataclass, then implement `universe`, `build_entry` and `should_exit`. Put it in a subpackage of `packages/strategies/src/strategies/` whose `__init__.py` sets `PLUGIN = strategy_plugin(YourStrategy)`. Stdlib + numpy only.

## Configuration

All settings come from `services/api/.env`, which `environment.py` loads into the process environment by absolute path (variables already set win). The shared packages read plain environment variables and never look for a file. Credentials live only there: never in `~/.aws` or other global config, which on a shared machine may belong to another account. `.env.example` lists every variable.

| Variable | Read by | Purpose |
| --- | --- | --- |
| `DATABASE_BACKEND`, `STORAGE_BACKEND`, `AUTH_BACKEND` | The API's `Settings` | Which plugin backs each component |
| `DATABASE_URL` | `db/postgres` | `postgresql+asyncpg://…` |
| `AWS__ACCOUNT_ID`, `AWS__ACCESS_KEY_ID`, `AWS__SECRET_ACCESS_KEY`, `AWS__REGION`, `AWS__BUCKET` | `object_store/s3` | The project's own AWS account; see [docs/aws.md](../docs/aws.md) |
| `LOCAL_STORAGE__ROOT` | `object_store/local` | Directory for market-data files and archived papers (`papers/`); defaults to `services/api/data/market` |

Run AWS CLI commands through `uv run quant-aws …`. It refuses to run unless the credentials belong to `AWS__ACCOUNT_ID`.

## Checks

```sh
cd apps/quant                       # ruff and mypy cover every package and service
uv run ruff check . && uv run ruff format --check .
uv run mypy                         # strict
cd services/api && uv run alembic check   # models vs. migrated schema
```

## Known gaps

- The simulator fills orders against the snapshot that triggered them.
- `dev_header` auth trusts the caller. Replace it with a real auth plugin before exposing the API.
