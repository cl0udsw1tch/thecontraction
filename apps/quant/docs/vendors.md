# Vendor considerations

Research behind the vendor choices for backtesting, underlying price data and paper trading. Facts were checked against vendor pages on **2026-12-01**. Prices and tiers change, so re-check before paying for anything. Items marked *unverified* come from secondary sources or inference.

## What we need

| Requirement | Detail |
| --- | --- |
| Instruments | US equity and index options |
| Granularity | **≤ 30 s preferred, 1 min acceptable.** Daily is only for building and testing the pipeline |
| Price data | **Bid/ask quotes preferred over trades.** Options trade sparsely, so trade bars leave gaps, and realistic fills need the spread |
| Expired contracts | Required. A backtest over past months needs contracts that have since expired |
| IV / greeks | Nice to have. We can compute them from the quote mid (Black-Scholes) |
| Concessions accepted | Short history, few tickers, limited intraday windows (e.g. first and last 30 minutes) |
| Budget | **$0 at this stage** |

## Current decisions

- **Backtest engine:** QuantConnect is a backtester plugin (`backtesters/quantconnect` in the backtest worker). Its free cloud tier works for manual backtests. Driving it from our backend needs its API, which needs the Researcher tier.
- **Free testing path:**
  1. Build the local engine on [options-dataset-hist](#options-dataset-hist-github) (daily, free, no signup).
  2. Then add Alpaca for intraday trades (free signup).
  3. If a card on file is acceptable, use Databento's $125 credit for 1-second quotes.
- **Paper trading:** Alpaca, or IBKR if we'll trade live there. Every paper simulator fills optimistically, so paper trading checks the plumbing, not the edge.
- **Storage:** intraday market data goes in Parquet queried with DuckDB, not Postgres. Postgres holds app state (users, configuration, runs, results).

---

## Backtesting engines

### QuantConnect (LEAN) — default

**Free tier:**
- **Data:** cloud backtests with options minute data from AlgoSeek, quotes and trades, back to 2012 ([data](https://www.quantconnect.com/data/algoseek-us-equity-options)). The finest options resolution is 1 minute.
- **Limits:** one backtest at a time, a 20-second launch delay, 200 backtests a day, 10 KB of logs per backtest, 10K orders per backtest, and 25 files of 32 KB per project ([resources](https://www.quantconnect.com/docs/v2/cloud-platform/organizations/resources)).
- **No REST API.** Creating projects, uploading files, compiling and reading backtests all need **Quant Researcher, about $84/mo** ([pricing](https://www.quantconnect.com/pricing), [tier features](https://www.quantconnect.com/docs/v2/cloud-platform/organizations/tier-features)). The LEAN CLI is paid too.

**Researcher tier:**
- Two backtest nodes, 100 KB of logs and 10M orders per backtest, and 50 files of 64 KB.
- Paper and live trading through IBKR, tastytrade, Schwab, TradeStation or Alpaca.

**Terms** (v1.5, [terms](https://www.quantconnect.com/terms)):
- Allowed: driving it programmatically through the API, and storing **our own backtest results** (statistics, equity curves, orders) in our database.
- **Forbidden:** exporting QuantConnect market data (chains, IV, greeks).
- The license covers personal or internal business use only. A small team counts as internal.

**Running LEAN locally:**
- The engine is open source.
- QuantConnect's data costs about $0.15 per contract per day per file at minute resolution, or $46,320 for the bulk download ([local data](https://www.quantconnect.com/docs/v2/lean-cli/datasets/quantconnect/equity-options)). Bringing your own data avoids that.

**API details:**
- There's no official Python REST client, so we use plain HTTP.
- Base URL: `https://www.quantconnect.com/api/v2/`.
- Auth: Basic `base64(user_id:sha256(token:timestamp))` plus a `Timestamp` header.

### Other engines considered

| Option | Verdict |
| --- | --- |
| Simulator (ours) | Built (`backtesters/simulator/`). `SimulatorBacktester` replays chains from any data source's `ChainSource`, which is how data-only vendors become usable for backtests |
| ORATS backtester | Web dashboard, $99/mo ([pricing](https://orats.com/pricing)). Its API backtesters are paid add-ons on a data plan |
| Option Alpha | No-code bots, backtester from about $99/mo. No Python API, so it doesn't fit |
| backtrader / vectorbt | No option chains, greeks, assignment or multi-leg margin; we'd build all of it |

---

## Historical options data

### Comparison

| Vendor | Finest granularity | Quotes or trades | IV / greeks | History | Free access | Paid entry | Plugin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [Databento](#databento) | **1 s** (CBBO-1s) | **Quotes** + trades | No | 1 s from 2023-03-28; 13+ years overall | $125 credit, **card on file** | Pay per GB; $199/mo | `databento` (planned) |
| [Alpaca](#alpaca-data) | Tick trades; 1-min bars | Trades only | Current snapshot only | Feb 2024 on | **Signup only** | Paid plans for live OPRA | not yet |
| [CuteMarkets](#cutemarkets) | Tick trades; 1-min bars | Trades (quotes on Expert) | No historical | 3 years rolling (free) | **No card** | €49 / €99–119 per month | `cutemarkets` (planned) |
| [Massive](#massive-formerly-polygonio) | 1-min bars | Trade bars | Historical greeks on $199 | 2 years (free) | Free tier | $29 / $79 / $199 per month | `massive` (planned) |
| [ThetaData](#thetadata) | Tick NBBO (Standard) | Quotes + trades | Yes (paid) | 2016 on (Standard) | Daily only | $40 / $80 / $160 per month | `thetadata` (planned) |
| [ORATS](#orats) | 1 min | Quotes + smoothed IV | **Yes**, cleaned | 2007 on (daily) | None | $599 one-time daily files | `orats` (planned) |
| [Alpha Vantage](#alpha-vantage) | Daily | Quotes | Yes, raw | 2008 on | None (premium only) | $49.99/mo | `alpha_vantage` (planned) |
| [options-dataset-hist](#options-dataset-hist-github) | Daily (4 PM) | Quotes | Yes, raw | 2008–2025 | **Free, no signup** | — | `options_dataset_hist` (**implemented**) |
| [DoltHub](#dolthub) | Daily, sparse | Quotes | Yes | 2019 on | **Free** | — | `dolthub` (planned) |
| [lse-data](#lse-data) | 1 s / 30 s bars | Trades only | Partial | Oct 2025 on | **Free** | — | not yet |
| [IVolatility](#others) | 1-min snapshots | Quotes | Yes | 2011 on | 7-day trial (card likely) | Paid | — |

**Bottom line for $0:** no source has sub-minute *quotes* for free without a card on file.
- Databento's credit is the closest: 1-second quotes, but it needs a card.
- Without a card, the finest is tick-level *trades* from Alpaca or CuteMarkets.
- For daily data with quotes and greeks, options-dataset-hist is free and needs no signup.

### Databento

- **Schemas** (dataset `OPRA.PILLAR`, [catalog](https://databento.com/catalog/opra/OPRA.PILLAR)): CMBP-1, CBBO-1s, CBBO-1m, TCBBO, Trades, OHLCV-1s/1m/1h/1d, Statistics, Status, Definition. CBBO-1s and TCBBO start 2023-03-28.
- **Price per GB**, from the live estimator on [pricing](https://databento.com/pricing):

  | Schema | $/GB |
  | --- | --- |
  | CBBO-1s / CBBO-1m (consolidated bid/ask) | **$18** |
  | Trades | $28 |
  | OHLCV-1s / 1m (bars built from trades) | $70 |
  | CMBP-1 (every quote change; terabytes a day) | $1.80 |

- **Credit:** $125 for new users, expiring 6 months after signup, one per team ([credits FAQ](https://databento.com/docs/faqs/usage-pricing-and-data-credits)). **A card on file is required** ([why](https://databento.com/blog/why-payment-information-required)).
- **Subscriptions:** Standard is $199/mo and includes 1 year of quote history.
- **Pricing basis:** billed on uncompressed size. `metadata.get_cost` returns an exact quote before you download. Python package: `databento`.
- **No IV or greeks**; we'd compute them.
- **What $125 buys** (≈ 6.9 GB of CBBO). This assumes ~80-byte rows and one row per contract per interval, an upper bound and *unverified*; confirm with `get_cost`.

  | SPY contract set | Sampling | Session | ≈ $/day | $125 lasts |
  | --- | --- | --- | --- | --- |
  | ~160 contracts (2 expiries, ±20 strikes) | 1 s | Full day | $5.40 | ~1 month |
  | ~160 contracts | 1 s | First + last 30 min | $0.83 | ~7 months |
  | ~160 contracts | 1 min | Full day | $0.09 | years |
  | ~800 contracts (10 expiries) | 1 s | First + last 30 min | $4.15 | ~1.5 months |

### Alpaca (data)

- **Basic plan:** $0 with signup only. Tick trades and 1-minute and longer bars from Feb 2024. 200 requests a minute, and only data older than 15 minutes ([plans](https://docs.alpaca.markets/docs/about-market-data-api), [historical options](https://docs.alpaca.markets/docs/historical-option-data)).
- **No historical quotes**, only the latest. Greeks only in current snapshots.
- **Use the real feed:** Alpaca staff say free-plan bars come from real OPRA data. The separate "indicative" feed is randomized and **not suitable for backtesting** ([forum](https://forum.alpaca.markets/t/data-source-for-option-historical-bars/17704)).
- *Unverified:* whether expired contracts are reachable on the free plan. A forum post says they're listed with `status=inactive`.
- Same account as our paper-trading pick. [piekstra/options-data](https://github.com/piekstra/options-data) is a working example of pulling 5-minute option bars from this API.

### CuteMarkets

- **What it is:** the API behind [cutebacktests](https://github.com/cutemarkets/cutebacktests), which ships no data itself.
- **Plans** ([pricing](https://cutemarkets.pages.dev/pricing), [rate limits](https://cutemarkets.pages.dev/docs/rate-limits)):

  | Plan | Price | Lookback | Limits | Quotes |
  | --- | --- | --- | --- | --- |
  | Free | €0, "No credit card required" | 3 years | 10 requests/min, 5,000/day; personal evaluation only | No |
  | Developer | €49/mo | 7 years | — | No |
  | Expert | €99–119/mo | 10 years | — | Tick NBBO |

- **Bars** are minute, hour or day, with no second bars. No historical IV or greeks.
- **Origin:** routes mirror Polygon/Massive, but the upstream source isn't stated. *Unverified:* expired-contract coverage.

### Massive (formerly Polygon.io)

- **Rebrand:** Polygon.io became Massive on 2025-10-30; the old API domain still works ([options](https://massive.com/options)).
- **Tiers:**

  | Tier | Adds | History |
  | --- | --- | --- |
  | $0 | 1-minute and daily bars; 5 calls/min | 2 years |
  | $29 | Snapshots, flat files | — |
  | $79 | Trades | — |
  | $199 | Quotes, historical greeks/IV | 5+ years |

- Expired contracts via `expired=true`. *Unverified:* whether signup needs a card.

### ThetaData

- **Tiers** ([pricing](https://www.thetadata.net/pricing)):

  | Tier | Price | Data | History |
  | --- | --- | --- | --- |
  | Free | $0 | Daily | 2023-06 on |
  | Value | $40/mo | 1 minute | 2020 on |
  | Standard | $80/mo | Every trade and quote change | 2016 on |
  | Pro | $160/mo | Same | 2012 on |

- Pure-Python library since May 2026, with no Java terminal needed ([announcement](https://thetadata.net/blog/2026-05-05-introducing-the-theta-data-python-library)).
- The best value once paying: Standard gives tick quotes you can sample at any interval.

### ORATS

- **No free tier or trial** ([pricing](https://orats.com/pricing)). Sample files are available through ORATS University.
- **Data API:**

  | Plan | Price | Requests |
  | --- | --- | --- |
  | Delayed (includes daily history from 2007) | $199/mo | 20K/month |
  | Live | $299/mo | — |
  | Intraday | $599/mo | — |

  Requests count per underlying per day.
- **Files:** daily data from 2007 for **$599 one-time**. 1-minute data from Aug 2020 at $599 plus $49/mo for one symbol, or $1,999 plus $199/mo for all symbols.
- **Strength:** cleaned, smoothed volatility surfaces and derived indicators.
- **Gotcha:** the "daily" snapshot is taken 14 minutes before the close.
- **IBKR:** not bundled. ORATS's $99/mo dashboard can connect to an IBKR account to place trades ([orats.com/ib](https://orats.com/ib)); it's not affiliated with IBKR.

### Alpha Vantage

- **Premium only:** `HISTORICAL_OPTIONS` isn't on the free tier. The cheapest plan is $49.99/mo with 75 requests/min and no daily cap ([premium](https://www.alphavantage.co/premium/)).
- **What a call returns** (confirmed with the public demo key): a full chain per symbol per date back to 2008, **including contracts that have since expired**, with bid/ask and sizes, mark, last, volume, open interest, IV and greeks.
- **Quality caveat:** values are raw. A deep in-the-money IBM call came back at 421% IV with a stale last price, so filter on bid/ask/mark.
- **Licensing is unclear:** the plans come in two unlabeled price groups ($49.99 vs $499), and the terms don't say whether downloaded data may be kept.

### options-dataset-hist (GitHub)

- **Where:** [anahatsingh-ui/options-dataset-hist](https://github.com/anahatsingh-ui/options-dataset-hist), MIT license.
- **Coverage:** SPY, QQQ and IWM daily chains, **2008–2025**, about 53.4M rows and 1.6 GB of yearly Parquet files. One 4 PM ET snapshot per contract per day.
- **Columns:** bid/ask with sizes, mark, last, volume, open interest, IV and greeks. Expired contracts are included, as is `underlying_prices.parquet` with daily OHLCV.
- **Provenance:** a preservation mirror of Philipp Dubach's dataset, whose original went offline in 2026. Its columns match Alpha Vantage's response exactly, so it's likely an Alpha Vantage bulk pull (*inferred*): expect raw-IV outliers, and the rights to redistribute are unclear. Fine for internal testing.
- **Not intraday.**
- **Implemented:** the `historical_data/options_dataset_hist/` plugin streams it from the object store (`s3://bayes-broker-market-data/options-dataset-hist/`) via DuckDB. Loaded so far: **SPY 2024-01-02 to 2025-12-12** (491 trading-day snapshots; one, 2024-01-15, is a market holiday and is dropped by the join on underlying prices).

### DoltHub

- **Where:** [post-no-preference/options](https://www.dolthub.com/repositories/post-no-preference/options), free and queryable by SQL.
- **Coverage:** daily from 2019-02-09, updated daily.
- **Fields:** bid, ask, IV and greeks; no volume, open interest or underlying price.
- **Sparse:** SPY on 2026-11-30 had only 4 expiries, which skipped the monthly, and 27 strikes about $15 apart. Good for exploring, too thin for precise backtests.

### lse-data

- **Where:** [londonstrategicedge/lse-data](https://github.com/londonstrategicedge/lse-data). Free, 50 GB a month.
- **Data:** 1 s to 1 d bars, including 30 s, built from OPRA trades since **Oct 2025** only.
- **No quotes.** Open issues: bid/ask always null ([#7](https://github.com/londonstrategicedge/lse-data/issues/7)), no 0DTE rows ([#4](https://github.com/londonstrategicedge/lse-data/issues/4)), expired contracts in chains ([#9](https://github.com/londonstrategicedge/lse-data/issues/9)).
- **Provenance unclear:** free full OPRA from a small company is unusual.

### Others

| Source | Why not (now) |
| --- | --- |
| Interactive Brokers (data) | No historical data for **expired options** ([limitations](https://interactivebrokers.github.io/tws-api/historical_limitations.html)). Strict pacing: 60 requests per 10 minutes, and bars of 30 s or less only for the last 6 months. Fine for paper and live, not for backtest data |
| IVolatility | 1-minute snapshots with bid/ask and greeks from 2011. 7-day trial (25M records), card likely ([plans](https://www.ivolatility.com/data-cloud-api/)) |
| Cboe DataShop | Free samples are a single snapshot. Paid products are priced through a cart calculator |
| OptionsDX | SPX/SPY/QQQ files up to 1-minute, 2010–2023, priced $0–$50; unclear which are free ([product](https://www.optionsdx.com/product/spx-option-chain/)) |
| historicaloptiondata.com | Daily CSVs from 2002; full history $1,150–2,035 one-time |
| Tradier (data) | Tick data for 5 days and 1-minute for 20 days; no history for expired options |
| FlashAlpha | Historical data needs the $1,199–1,499/mo tier ([pricing](https://flashalpha.com/pricing)) |
| Intrinio | Intraday options are enterprise-only |
| cTrader | Forex/CFD platform; no listed options |
| GitHub scrapers (Yahoo, Nasdaq, CME, TradingView) | Live chains only and terms-of-service risk |

---

## Underlying (equity / ETF) price data

The engine needs the underlying's price alongside each chain snapshot.

| Source | Coverage | Granularity | Notes |
| --- | --- | --- | --- |
| options-dataset-hist `underlying_prices.parquet` | SPY, QQQ, IWM, 2008–2025 | Daily OHLCV | Ships with the options data; enough for the daily engine |
| [piekstra/market-data](https://github.com/piekstra/market-data) | **18 leveraged ETFs only** (TQQQ, SOXL, SPXL, TSLT, …); **no SPY/QQQ/IWM** | 5-minute candles (daily for Cboe indices) | AGPL-3.0; Parquet per symbol per day; sourced from Alpaca, Yahoo and Cboe. Useful only if we trade those tickers |
| [piekstra/market-data-live](https://github.com/piekstra/market-data-live) | — | — | Placeholder with no code or data yet; planned WebSocket streaming |
| Alpaca stock bars | US stocks and ETFs | Down to 1 minute | Free with the same signup as Alpaca options data. *Unverified:* free-plan feed (IEX vs full SIP) and history depth |
| Yahoo Finance | US stocks and ETFs | 5 minutes, about 60 days | No auth (per piekstra/market-data), but unofficial with terms-of-service risk |
| Cboe | VIX and indices | Daily, VIX from 1990 | No auth (per piekstra/market-data) |
| Databento US Equities | US stocks and ETFs | Down to tick | Separate dataset; *unverified* price per GB |
| Put-call parity | Any underlying in an option chain | Same as the option data | Derive it from call/put mids at the same strike and expiry; no extra source needed |

---

## Paper trading

| Broker | Options / multi-leg in paper | Fill realism | Access | Notes |
| --- | --- | --- | --- | --- |
| **Alpaca** (recommended) | Yes; `order_class=mleg`; every paper account gets Level 3 ([docs](https://docs.alpaca.markets/docs/options-level-3-trading)) | Fills at the NBBO with no size check; 10% random partial fills; no slippage ([paper](https://docs.alpaca.markets/docs/paper-trading)) | Free; paper-only account with just an email | Official `alpaca-py`; best developer experience. Legs can't be cancelled individually |
| Interactive Brokers | Combos supported but "limited" | Top-of-book fills only; stops simulated | **Needs an approved, funded live account**; TWS or Gateway running | Live data is shared from the live username. Choose it if we'll go live on IBKR |
| QuantConnect | Yes, through its paper brokerage | LEAN fill models | Researcher tier plus a live node | Live deployment API not yet verified |
| Tradier | 2–4 leg multileg and combo orders | Fills against 15-minute delayed data | Needs a Tradier brokerage account ([docs](https://docs.tradier.com/)) | No streaming; no official Python SDK |
| tastytrade | Up to 4 legs | Fills at the midpoint | Self-serve cert sandbox that resets every 24 h ([sandbox](https://developer.tastytrade.com/docs/sandbox)) | No REST market data in the sandbox; unofficial SDK |
| Schwab | — | — | — | *Unverified:* no API paper environment (paperMoney is UI-only) |
| Webull | Options in paper since July 2026 | — | Official SDK | *Unverified:* multi-leg orders through the API |

Paper fills are optimistic everywhere: Alpaca ignores size, tastytrade fills at mid, IBKR uses top of book. Judge strategy edge by the backtester's fill model, not by paper P&L.

---

## Where each vendor lives in the code

Each vendor is a plugin in every component it supports, in `packages/historical_data/src/historical_data/<key>/`, `packages/live_data/src/live_data/<key>/`, `services/backtest_worker/src/backtest_worker/modules/backtesters/<key>/` or `services/trading_worker/src/trading_worker/modules/brokers/<key>/`, each exposing a `PLUGIN`. Each component's `manager.py` discovers them and builds the configured one (see [the API README](../services/api/README.md#how-plugins-work)). A run or trading job that names a planned vendor fails with the reason.

| Capability | Built | Planned (declared, not built) |
| --- | --- | --- |
| Backtesting | `backtesters/quantconnect` (runs in QuantConnect's cloud); `historical_data/options_dataset_hist` (chains for the simulator) | `thetadata`, `databento`, `massive`, `orats`, `alpha_vantage`, `dolthub`, `cutemarkets`: data sources; each becomes a `ChainSource` (a coverage plus a feed function) replayed by the simulator |
| Paper trading (replaying held data) | brokers: `paper` (simulated account) | — |
| Live data | — | live data: `thetadata`, `databento`, `alpaca`, `interactive_brokers` |
| Live trading | — | brokers: `quantconnect`, `alpaca`, `interactive_brokers`, `tradier`, `tastytrade` |

Discussed but not yet a plugin: Alpaca as a data provider, lse-data.

## Open questions

- Databento: actual bytes per row and rows emitted per interval for CBBO-1s. Run `get_cost` once an account exists.
- Alpaca free plan: expired-contract coverage, and the stock data feed and its history depth.
- Massive and IVolatility: whether signup or the trial needs a card.
- QuantConnect: response shapes for `backtests/read`, chart and orders. Our models follow the docs but haven't been run against the live API.
