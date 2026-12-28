# Backtest worker

Worker service that runs backtest jobs. The API only queues them (`POST /backtests` writes a `queued` row); any number of these workers claim queued jobs from the shared Postgres database, execute each on a backtester, and record progress, results or the failure on the run. Nothing calls the workers: the database is the queue.

## Run it

```sh
cd services/backtest_worker
uv sync --all-packages                     # the workspace venv (apps/quant/.venv), if not done yet
cp .env.example .env                       # DATABASE_URL (the API's database), storage, DEFAULT_BACKTESTER
uv run quant-backtest-worker               # waits for work until SIGINT/SIGTERM
uv run quant-backtest-worker --drain       # executes what's queued, then exits (e.g. a scheduled task)
```

Run migrations from the API (`services/api`, `uv run alembic upgrade head`); this service has no schema of its own.

## How runs are claimed

- **Claim.** A worker takes the oldest run that is `queued`, or `running` under an expired lease, with `SELECT … FOR UPDATE SKIP LOCKED`, so concurrent workers never take the same run. Claiming sets `claimed_by` (`WORKER_ID`), `lease_expires_at` (`LEASE_SECONDS` ahead) and increments `attempts`.
- **Lease.** While a run executes, its worker renews the lease every third of `LEASE_SECONDS`. If the worker dies, the lease lapses and another worker claims the run. Every write re-reads the run under lock and checks the claim, so a worker that stalled past its lease abandons the run instead of writing over its successor.
- **Resume or rerun.** A reclaimed run resumes from its recorded `backtester_handle` if the backtester's runs live outside the worker (QuantConnect); otherwise (the simulator) it's submitted again.
- **Give up.** A run claimed `MAX_ATTEMPTS` times without finishing is failed as abandoned.
- **Shutdown.** On SIGINT/SIGTERM a worker stops claiming and hands its in-flight runs back to the queue, without counting the attempt.
- **Backtester.** A run names a backtester (a plugin key such as `quantconnect`, or a historical data source with option chains, replayed by the simulator), or leaves it empty for the worker's `DEFAULT_BACKTESTER`; the worker records the key it used.

## Layout

```
src/backtest_worker/
├── main.py            quant-backtest-worker: builds the components, runs the worker until stopped (or drained)
├── settings.py        Plugins, default backtester, queue knobs
├── environment.py     Loads services/backtest_worker/.env into the environment
├── tables.py          The tables this service uses (backtest_runs; users by key only)
└── modules/
    ├── runs/          RunWorker: claim, execute under a lease, record (service.py); result records (results.py)
    └── backtesters/   ── Backtester component ───────────────────────────
        ├── interface.py   Backtester (resumable, validate, submit, progress, result), BacktesterPlugin
        ├── manager.py     Backtesters: key → a backtester plugin, or the simulator on a historical source
        ├── types.py       BacktestSpec, BacktestResult, Statistics, Fill, EquityPoint
        ├── simulator/     Our step-by-step simulation (BacktestSimulation, SimulatorBacktester)
        └── quantconnect/  Plugin: backtests in QuantConnect's cloud (client, bundle, LEAN runtime)
```

The jobs themselves (entity, tables, repository with the claim queries) are the `backtest_jobs` package, shared with the API. The trading rules the simulator enforces are in the [API README](../api/README.md#trading-rules).

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_BACKEND`, `STORAGE_BACKEND` | Which plugin backs each component |
| `DEFAULT_BACKTESTER` | For runs that don't name one (default `options_dataset_hist`) |
| `WORKER_ID` | Names the worker in its claims; default `<hostname>:<pid>`, unique per live worker |
| `CONCURRENCY` | Runs executed at once (default 1) |
| `QUEUE_POLL_SECONDS`, `PROGRESS_POLL_SECONDS` | Waits between looks at an empty queue (5) and between status checks of a running backtest (10) |
| `LEASE_SECONDS`, `MAX_ATTEMPTS` | Claim length (120) and claims per run before it's failed (3) |
| `DATABASE_URL`, `AWS__*`, `LOCAL_STORAGE__ROOT` | As for the API |
| `QUANTCONNECT__USER_ID`, `QUANTCONNECT__API_TOKEN`, `QUANTCONNECT__ORGANIZATION_ID` | `backtesters/quantconnect`: API access (Researcher tier) |

## Known gaps

- QuantConnect's API needs the paid Researcher tier, so `backtesters/quantconnect` hasn't run against the live API; its response models follow the docs.
- Workers poll for work (`QUEUE_POLL_SECONDS`); `LISTEN/NOTIFY` would wake them at once if the delay ever matters.
