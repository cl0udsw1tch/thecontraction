# Bayes Broker

Research platform for measuring the efficacy of options trading strategies through backtesting and paper trading.

## Repository layout

| Path | What it is | Docs |
| --- | --- | --- |
| `services/api/` | Python HTTP API (FastAPI, Python 3.12+) that owns the database schema and serves the web app: strategies, market history, papers; queues backtests and trading jobs. Built as plugins: database, storage, auth and vendors are each swappable packages. | **[services/api/README.md](services/api/README.md)** |
| `services/backtest_worker/` | Python worker that claims queued backtest jobs from Postgres and runs them (simulator or QuantConnect). Run any number. | **[services/backtest_worker/README.md](services/backtest_worker/README.md)** |
| `services/trading_worker/` | Python worker that runs trading jobs: paper replays of held data through a broker's paper account (our simulated one by default); live trading on real-time data, behind risk limits, a loss limit and a kill switch (it needs a built live data source and broker, which don't exist yet). | **[services/trading_worker/README.md](services/trading_worker/README.md)** |
| `packages/` | Python libraries the services share, in one uv workspace (`pyproject.toml`): `market_types` (option market and order types), `plugin_framework` (the plugin mechanism) and `errors`, `strategies`, `pricing` and `inference` (uploaded to QuantConnect), `database` (plus the work queue mechanism) and `object_store`, `historical_data` (held chains and series) and `live_data` (real-time streams), `trading_engine` (shared by backtests, paper and live), `trained_models`, and `backtest_jobs` and `trading_jobs` (work queued for the workers, with status and results). | [Layout](services/api/README.md#layout) |
| `services/web/` | Next.js 16 app (React 19, TypeScript, Tailwind CSS 4). Talks only to the API's HTTP API, server-side. | [Web](#web) below |
| `docs/` | Decisions and setup: vendor research, AWS setup. | [vendors.md](docs/vendors.md), [aws.md](docs/aws.md) |
| `papers/` | The paper library behind the Papers tab: categories, tags and a LaTeX summary per paper, imported into the database by the API. | [papers/README.md](papers/README.md) |

How the pieces connect:

- **Database:** PostgreSQL 18; the API owns its schema (migrations). The web app never touches it.
- **Market data:** Parquet files in S3 (`bayes-broker-market-data`), queried in place with DuckDB.
- **Backtests:** the API queues a backtest job in Postgres; backtest workers claim it and run it on the simulator (over a historical data source's option chains) or on QuantConnect.

**Credentials** (database URL, QuantConnect, AWS) live only in the gitignored `services/api/.env`, `services/backtest_worker/.env`, `services/trading_worker/.env` and `services/web/.env`, never in global config such as `~/.aws`.

## Web

### Prerequisites

- Node.js 24+

### Setup

```sh
cd services/web
cp .env.example .env      # then set DEV_USER_ID (below)
npm install
npm run dev
```

The app runs at <http://localhost:3000>. The home page shows whether the API's `GET /health` is reachable.

`services/web/.env` holds two server-only values: `BACKEND_URL` (default `http://localhost:8000`) and `DEV_USER_ID`, the user the web app acts as with the API's `dev_header` auth plugin. Create one with `quant-register-user` in `backend/` and paste its id. Both are validated with Zod at startup (`src/lib/env.ts`).

### Pages

| Route | What it shows |
| --- | --- |
| `/strategies` | Every strategy in the API's registry, by name. |
| `/strategies/[key]` | One strategy. A Bayesian one gets the analysis workbench: its chart over a contract's history (mock or real data), the decision at the current tick (premium, MAP forecast, forecast σ, buy/sell/hold, state estimates, fingerprint), its configuration, and its equations. Drag across the chart to set the prior window; click a bar to make it the current tick. Others show their default configuration. |
| `/history` | One price chart per tracked ticker, each with its own data source and range. Track and untrack tickers here. |
| `/papers` | The paper library, grouped by category, with a tag filter. A paper with a summary or a PDF opens its page; one without opens its link. |
| `/papers/[id]` | A paper: its summary of the key mathematical results (LaTeX), the PDF in a frame (our archived copy from the object store, or a PDF its links lead to), and its links. |
| `/ui` | The component library. |

Every chart takes range presets, zoom (shrink/expand around the centre), pan, and exact start/end dates, all kept inside the data's coverage.

### Data flow

- **Server Components** read the API directly with `backendFetch` (`src/lib/backend.ts`).
- **Client Components** read through `/api/*` (`src/app/api/[...path]/route.ts`), a Route Handler proxy that adds the server-side credentials, so neither the API's URL nor the user id reaches the browser. Route Handlers are used rather than Server Actions because actions run one at a time per client, and charts load in parallel.
- **Mutations** (tracking a ticker) are Server Actions that call `refresh()`.
- **Everything is validated with Zod.** Every response is parsed against its schema in `src/lib/api/schemas.ts` (types are inferred from these, not written by hand), and forms validate before anything is sent.
- **Strategy configuration forms are generated.** `src/lib/parameters.ts` turns the JSON Schema the API publishes for a strategy's parameters into both the form and its Zod validator, so a new strategy or parameter needs no frontend change. A handful of conventional paths (`instrument.contract`, `data.source`, `forecast.horizon_steps`, `schedule.weekdays`) get richer controls in the workbench. Rules the schema can't express (such as `horizon_steps` between 1 and 3) are checked by the backend, whose message is shown under the chart.

### Scripts

| Command             | Purpose              |
| ------------------- | -------------------- |
| `npm run dev`       | Start the dev server |
| `npm run build`     | Production build     |
| `npm run lint`      | ESLint               |
| `npm run typecheck` | TypeScript, no emit  |

### Structure

```
services/web/src/
├── app/                    # Routes (App Router)
│   ├── strategies/         # /strategies and /strategies/[key]
│   ├── history/            # /history, plus its Server Actions
│   ├── papers/             # /papers and the reader at /papers/[id]
│   ├── api/[...path]/      # Proxy to the API for client-side reads
│   └── ui/                 # Component showcase at /ui
├── components/
│   ├── strategies/         # Analysis workbench, chart, readout, generated parameter form
│   ├── charts/             # Chart.js theme, range controls, price chart
│   ├── history/            # Ticker chart card, track form
│   ├── papers/             # Paper card, PDF reader
│   ├── layout/             # App shell (header, nav, page header)
│   ├── math/               # KaTeX rendering (server-side)
│   └── ui/                 # Shared UI component library
└── lib/
    ├── api/                # Zod schemas and the typed browser-side client
    ├── hooks/              # useQuery (abortable fetches), useDebouncedValue, useToday
    ├── backend.ts          # Server-only client for the Python API
    ├── env.ts              # Validated server environment
    ├── parameters.ts       # JSON Schema → form fields and Zod validator
    ├── dates.ts            # UTC ISO-date helpers and range clamping
    └── cn.ts               # className merge helper
```

### Design system

Dark-only, minimal. All colors are semantic tokens defined in `src/app/globals.css` (`bg`, `surface`, `border`, `fg`, `accent`, `positive`, `negative`, …). The default Tailwind palette is disabled, so `bg-surface` and `text-fg-muted` work but `bg-zinc-900` does not — retheme by editing the tokens, not components.

Components come from `@thecontraction/ui-components` (`packages/ui-components` at the repo root) and are dependency-light and server-component friendly; `Dialog` (built on the native `<dialog>` element), `SegmentedControl` and `Switch` are client components. Variants use `class-variance-authority`. Each component is imported from its own file:

```tsx
import { Button } from "@thecontraction/ui-components/button";
```

Available: `Badge`, `Button`, `Card`, `Dialog`, `Field`, `Input`, `Kbd`, `Label`, `SegmentedControl`, `Select`, `Separator`, `Skeleton`, `Spinner`, `Stat`, `Switch`, `Table`, `Textarea`. See most of them at `/ui`.

Charts use Chart.js. Its canvas can't read CSS variables, so `src/components/charts/theme.ts` resolves the same tokens to RGB in the browser; charts never hard-code colors.

### Notes

- **Cache Components is on** (`next.config.ts`). Uncached data reads, such as API calls, must sit inside a `<Suspense>` boundary or be cached with `"use cache"`; see `src/app/page.tsx` for the pattern. The same goes for `usePathname()` on routes with dynamic params, which is why `NavLink` wraps its highlight in `<Suspense>`.
- Next.js 16 differs from older versions; `web/AGENTS.md` points coding agents at the version-matched docs in `node_modules/next/dist/docs/`.

## Local Postgres

Local development uses PostgreSQL 18 from Homebrew:

```sh
brew install postgresql@18
brew services start postgresql@18                       # starts now and at login
/opt/homebrew/opt/postgresql@18/bin/createdb bayes_broker
```

Connection URL for `services/api/.env`: `postgresql+asyncpg://<your macOS username>@localhost:5432/bayes_broker` (local trust auth, no password). Homebrew doesn't put `postgresql@18` binaries on `PATH`; add `/opt/homebrew/opt/postgresql@18/bin` to it to use `psql` directly.

## API

See **[services/api/README.md](services/api/README.md)**: setup, the plugin architecture, how to add a database, storage backend, auth provider, vendor, feature or strategy, configuration, and the trading rules.
