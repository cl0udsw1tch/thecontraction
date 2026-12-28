# Trading worker

Worker service that runs deployments: a strategy in the shared trading engine (`packages/trading_engine`), fed option chains, its orders executed in a broker account. The API only records deployments and stop requests; workers claim pending deployments from the shared Postgres database, the same way backtest workers claim backtest jobs (`database.queue`).

Each worker runs one account mode (`ACCOUNT_MODE`), so paper and live are separate deployments of this service: live credentials, IAM and risk limits stay away from paper.

- **Paper** deployments replay a historical data source's held chains over a date window, as fast as they can, as a batch: not in real time. Orders execute in the broker's paper account; the default, `paper`, is our simulated account, filling against the replayed quotes exactly as the backtests simulator does, so a paper deployment of a strategy reproduces its backtest over the same data.
- **Live** deployments aren't available yet: they need the safeguards in `modules/safeguards/` (kill switch, position and loss limits, idempotent orders, resuming after restarts), a broker with a live account and a real-time chain stream (`packages/live_data`).

## Run it

```sh
cd services/trading_worker
uv sync --all-packages                     # the workspace venv (apps/quant/.venv), if not done yet
cp .env.example .env                       # ACCOUNT_MODE, DATABASE_URL (the API's database), storage
uv run quant-trading-worker                # waits for work until SIGINT/SIGTERM
uv run quant-trading-worker --drain        # runs what's queued, then exits
```

## How deployments run

- **Claim and lease** as for backtests (see [services/backtest_worker](../backtest_worker/README.md#how-runs-are-claimed)): `SELECT … FOR UPDATE SKIP LOCKED` on deployments of the worker's mode, a renewed lease, reclaiming after a crash, failing after `MAX_ATTEMPTS`, handing back on shutdown.
- **Checkpoints.** Every `CHECKPOINT_SECONDS` the worker records progress through the window and the result so far (statistics, equity curve, fills), and checks for a stop request.
- **Stopping.** `POST /deployments/{id}/stop` stops a pending deployment at once; for a running one it records the request, and the worker stops at its next checkpoint, keeping the result so far.
- **Reclaimed paper deployments** replay from the start: the replay is deterministic, so they end where the first worker would have.
- **Broker.** A deployment names a broker, or leaves it empty for `DEFAULT_BROKER`; the worker records the key it used.

## Layout

```
src/trading_worker/
├── main.py            quant-trading-worker: builds the components, runs deployments until stopped (or drained)
├── settings.py        Account mode, plugins, default broker, queue knobs
├── environment.py     Loads services/trading_worker/.env into the environment
├── tables.py          The tables this service uses (deployments; users by key only)
└── modules/
    ├── deployments/   DeploymentWorker: claim, replay through the trading engine, checkpoint, finish
    └── brokers/       ── Broker component ───────────────────────────────
        ├── interface.py   BrokerPlugin: a trading_engine.Venue factory per account mode (paper, live)
        ├── manager.py     Brokers: key and mode → venue
        ├── paper/         Plugin: our simulated paper account (SimulatedVenue)
        └── alpaca/, interactive_brokers/, quantconnect/, tastytrade/, tradier/   Planned plugins
```

The deployment records (entity, tables, repository with the claim queries, results) are the `trading_jobs` package, shared with the API.

## Configuration

| Variable | Purpose |
| --- | --- |
| `ACCOUNT_MODE` | `paper` or `live`: which deployments this worker runs |
| `DATABASE_BACKEND`, `STORAGE_BACKEND` | Which plugin backs each component |
| `DEFAULT_BROKER` | For deployments that don't name one (default `paper`) |
| `WORKER_ID`, `CONCURRENCY`, `QUEUE_POLL_SECONDS`, `LEASE_SECONDS`, `MAX_ATTEMPTS` | As for the backtest worker |
| `CHECKPOINT_SECONDS` | How often progress and results are saved and stop requests checked (5) |
| `DATABASE_URL`, `AWS__*`, `LOCAL_STORAGE__ROOT` | As for the API |
