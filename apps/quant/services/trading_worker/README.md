# Trading worker

Worker service that runs trading jobs: a strategy in the shared trading engine (`packages/trading_engine`), fed option chains, its orders executed in a broker account. The API only records trading jobs and stop requests; workers claim pending trading jobs from the shared Postgres database, the same way backtest workers claim backtest jobs (`database.queue`).

Each worker runs one account mode (`ACCOUNT_MODE`), so paper and live are separate deployments of this service: live credentials, IAM and risk limits stay away from paper.

- **Paper** trading jobs replay a historical data source's held chains over a date window, as fast as they can, as a batch: not in real time. Orders execute in the broker's paper account; the default, `paper`, is our simulated account, filling against the replayed quotes exactly as the backtests simulator does, so a paper trading job of a strategy reproduces its backtest over the same data.
- **Live** trading jobs trade a real broker account on a real-time chain stream (`packages/live_data`) until they're stopped. They're guarded by the safeguards below, and they need a broker with a live account and a live data source that are built: none is yet, so live trading jobs are rejected until one is (see [docs/vendors.md](../../docs/vendors.md)).

## Live trading and its safeguards

Real money is only at stake in a worker started with `ACCOUNT_MODE=live` **and** `LIVE_TRADING_ENABLED=true`; without the second it refuses to start. A live trading job must name its broker (none is assumed) and is trading real orders from the moment it's claimed.

| Safeguard | What it does |
| --- | --- |
| **Risk limits** (`RISK_*`) | The operator's, set on the worker; a job can't raise them. Each new entry is vetoed if it would exceed the order size, the number of open trades, or the share of the starting cash tied up as collateral. Exits are never vetoed. |
| **Loss limit** (`RISK_MAX_LOSS_FRACTION`) | If equity falls that far below the starting cash, trading halts: no new entries, every trade is closed if it can be, and the job fails with the reason. |
| **Kill switch** (`KILL_SWITCH_FILE`) | Create the file and every live job on the worker halts the same way, within a checkpoint even if the data stream is quiet. Delete it before starting live jobs again. It's a file so it works when the API and database don't. |
| **Stop** (`POST /trading-jobs/{id}/stop`) | Halts entries and closes every trade, retrying as new quotes arrive for up to `FLATTEN_TIMEOUT_SECONDS`. A trade that still can't be closed is named in the job's `error`, and the job still ends `stopped`. |
| **Safe retries** | Orders carry stable ids (`<job>:<trade>-open` / `-close`), and a live venue must ignore an id it has already seen (the broker's client order id). A restart can re-send an order without placing it twice. |
| **Resuming** | The engine's books (cash, trades, fills, equity) are saved to the job on every order and every checkpoint. A job reclaimed after a crash resumes from them with the same order ids. A strategy's own working state (e.g. a Kalman filter's estimates) isn't saved; it rebuilds from the stream. |
| **Fail loudly** | Any error while live (a broker error, a stream that ends) fails the job with the reason, saves the books, and says trades may still be open at the broker. Nothing retries a failed live job. |

The live capital is the job's `initial_cash`: the engine accounts for that sub-allocation, not the broker account's whole balance.

## Run it

```sh
cd services/trading_worker
uv sync --all-packages                     # the workspace venv (apps/quant/.venv), if not done yet
cp .env.example .env                       # ACCOUNT_MODE, DATABASE_URL (the API's database), storage
uv run quant-trading-worker                # waits for work until SIGINT/SIGTERM
uv run quant-trading-worker --drain        # runs what's queued, then exits
```

Live: `ACCOUNT_MODE=live LIVE_TRADING_ENABLED=true uv run quant-trading-worker` (see above).

## How trading jobs run

- **Claim and lease** as for backtests (see [services/backtest_worker](../backtest_worker/README.md#how-runs-are-claimed)): `SELECT … FOR UPDATE SKIP LOCKED` on trading jobs of the worker's mode, a renewed lease, reclaiming after a crash, failing after `MAX_ATTEMPTS`, handing back on shutdown.
- **Checkpoints.** Every `CHECKPOINT_SECONDS` the worker records progress through the window and the result so far (statistics, equity curve, fills), and checks for a stop request. A live job also saves its books (and does so on every order).
- **Stopping.** `POST /trading-jobs/{id}/stop` stops a pending trading job at once; for a running one it records the request, and the worker stops at its next checkpoint, keeping the result so far (a live job closes its trades first).
- **Reclaimed paper trading jobs** replay from the start: the replay is deterministic, so they end where the first worker would have.
- **Broker.** A paper trading job names a broker, or leaves it empty for `DEFAULT_BROKER`; the worker records the key it used. A live one must name its broker.

## Layout

```
src/trading_worker/
├── main.py            quant-trading-worker: builds the components, runs trading jobs until stopped (or drained)
├── settings.py        Account mode, plugins, default broker, queue knobs, live risk limits
├── environment.py     Loads services/trading_worker/.env into the environment
├── tables.py          The tables this service uses (trading jobs; users by key only)
└── modules/
    ├── trading_jobs/   TradingJobWorker: claim, then replay (paper) or trade live through the trading engine, checkpoint, finish
    ├── safeguards/    RiskLimits and RiskGuard (the engine's guard), KillSwitch
    └── brokers/       ── Broker component ───────────────────────────────
        ├── interface.py   BrokerPlugin: a trading_engine.Venue factory per account mode (paper, live)
        ├── manager.py     Brokers: key and mode → venue
        ├── paper/         Plugin: our simulated paper account (SimulatedVenue)
        └── alpaca/, interactive_brokers/, quantconnect/, tastytrade/, tradier/   Planned plugins
```

The trading job records (entity, tables, repository with the claim queries, results) are the `trading_jobs` package, shared with the API.

## Configuration

| Variable | Purpose |
| --- | --- |
| `ACCOUNT_MODE` | `paper` or `live`: which trading jobs this worker runs |
| `DATABASE_BACKEND`, `STORAGE_BACKEND` | Which plugin backs each component |
| `DEFAULT_BROKER` | For trading jobs that don't name one (default `paper`) |
| `WORKER_ID`, `CONCURRENCY`, `QUEUE_POLL_SECONDS`, `LEASE_SECONDS`, `MAX_ATTEMPTS` | As for the backtest worker |
| `CHECKPOINT_SECONDS` | How often progress and results are saved and stop requests checked (5) |
| `LIVE_TRADING_ENABLED` | Must be `true` for a worker with `ACCOUNT_MODE=live` to start (default `false`) |
| `RISK_MAX_ORDER_QUANTITY`, `RISK_MAX_OPEN_TRADES` | Largest order in combos (1), most trades open at once (3) |
| `RISK_MAX_COLLATERAL_FRACTION`, `RISK_MAX_LOSS_FRACTION` | Share of the starting cash that may be tied up (0.5); loss that halts trading (0.1) |
| `KILL_SWITCH_FILE` | A file that halts every live job while it exists (default `services/trading_worker/KILL_SWITCH`) |
| `FLATTEN_TIMEOUT_SECONDS` | How long a halt or stop keeps trying to close trades (60) |
| `DATABASE_URL`, `AWS__*`, `LOCAL_STORAGE__ROOT` | As for the API |
