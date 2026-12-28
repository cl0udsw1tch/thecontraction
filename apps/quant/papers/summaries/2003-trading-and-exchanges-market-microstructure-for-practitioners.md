---
title: Trading and Exchanges: Market Microstructure for Practitioners
year: 2003
basis: paper
---

Harris explains how trading works: who trades and why, the orders and market structures they use, and how these produce liquidity, transaction costs, informative prices, volatility and trading profits. Grown from his USC course, it is plain prose for traders, people who hire brokers, and regulators, with only occasional algebra. It is here for the economics behind the formal models: who loses when a quote is hit, what spreads pay for, which price moves reverse. Formulas are the book's unless marked as ours.

## Scope

After an introduction and a chapter of trading stories, 27 chapters follow in seven parts:

- **Part I, The Structure of Trading (Chapters 3–7):** the industry, orders, market structures, order-driven markets, brokers.
- **Part II, The Benefits of Trade (8–9)** and **Part III, Speculators (10–12):** informed traders, order anticipators, bluffers.
- **Part IV, Liquidity Suppliers (13–18):** dealers, bid/ask spreads, block, value and buy-side traders, arbitrageurs.
- **Part V, Origins of Liquidity and Volatility (19–20)** and **Part VI, Evaluation and Prediction (21–22).**
- **Part VII, Market Structures (23–29):** index markets and specialists through circuit breakers and insider trading.

Chapter 8 sorts traders into three kinds. Utilitarian traders (investors, borrowers, asset exchangers, hedgers, gamblers) trade for benefits other than profit. Profit-motivated traders are speculators and dealers. Futile traders think they are profit-motivated but have no edge.

## Key results

1. **Measured against the market, trading is zero-sum, and costs make it negative-sum.**

   $$
   \sum_i w_i\,(r_i - r_M) = -\bar c \le 0
   $$

   Here $w_i$ is trader $i$'s share of market value, $r_i$ their net return, $r_M$ the value-weighted index return and $\bar c$ the average trading cost (notation ours; Chapters 8 and 23). Speculators and dealers cannot profit trading only among themselves, so markets depend on utilitarian traders, whose losses fund them.

2. **The adverse selection part of the spread is the chance of an informed trader times the pricing error.** From Chapter 14's Glosten–Milgrom appendix:

   $$
   \mathbb{E}[V\mid\text{buy}] = (1-P)\,V + P\,(V+E) = V + PE, \qquad \tfrac12\,(A-B) - PE = 0 \;\Rightarrow\; A - B = 2PE
   $$

   The dealer values the asset at $V$, the next trader is informed with probability $P$ and equally likely to buy or sell, informed traders know the value is $V \pm E$, and $A$, $B$ are the ask and bid. Updating on the trade's side and breaking even against informed traders give the same $2PE$. A transitory transaction cost component (operating costs, inventory risk, any monopoly rent) completes the spread. The adverse selection part is permanent: after a buy both quotes rise by $PE$. Empirically it is usually the larger part. Hence the book's "most important lesson": uninformed traders lose with limit orders (filled when wrong, missed when right) and with market orders (paying the widened spread).

3. **Dealers manage inventory by moving both quotes together.**

   $$
   a = \hat V - \kappa\,(I - I^\ast) + \tfrac{s}{2}, \qquad b = \hat V - \kappa\,(I - I^\ast) - \tfrac{s}{2}
   $$

   $\hat V$ is the dealer's value estimate, $I$ the inventory, $I^\ast$ the target, $s$ the spread and $\kappa > 0$ (notation ours, for Chapter 13's Table 13-2). A long dealer lowers both quotes to attract buyers and deter sellers, and may also tilt sizes or hedge. Realized spreads thus trail quoted ones: a dealer quoting 35.0–35.3 who buys at 35.0, then sells at 34.9 after bad news, realizes $-0.1$.

4. **A standing limit order is a free option, and the spread must pay for it.** Sell limits are calls and buy limits puts struck at the limit price, worth more the longer they stand and the more volatile the value (Chapter 4). When traders are indifferent between limit and market orders (Chapter 14),

   $$
   s^\ast = m + 2\theta, \qquad g = \tfrac13 \cdot \tfrac12 \cdot 12\ \text{cents} = 2\ \text{cents}
   $$

   $s^\ast$ is the equilibrium spread, $m$ the expected cost of managing limit orders and $\theta$ the timing option a slow limit order gives faster traders (symbols ours, statement the book's). In the worked example a 20-dollar contract rises 12 cents with probability one third, and an opportunist then lifts a stale sell limit at 20 unless another buyer (probability one half) comes first. Half his expected gain $g$ is the limit seller's lost option value, half is taken from a dealer he steps ahead of. Free, instant repricing would make the spread zero; slow cancellation, volatility, information asymmetry and risk aversion widen it.

5. **Fundamental volatility persists, transitory volatility reverts, and Roll's model separates them.** From the Chapter 20 sidebar:

   $$
   P_t = V_t + \tfrac{S}{2}Q_t, \quad \Delta V_t = e_t \;\Rightarrow\; \operatorname{Var}(\Delta P_t) = \sigma^2 + \tfrac{S^2}{2}, \quad \operatorname{Cov}(\Delta P_t, \Delta P_{t-1}) = -\tfrac{S^2}{4}
   $$

   $V_t$ is a random walk with innovation variance $\sigma^2$, $Q_t = \pm 1$ marks an independent buyer or seller and $S$ is the spread, so $S = 2\sqrt{-\operatorname{Cov}}$. Fundamental volatility comes from information, transitory volatility from impatient uninformed traders, through bounce and imbalances that value traders reverse. It tracks transaction costs. Seeing only one-step reversal, Roll's model understates it. Chapter 21's Glosten–Harris sidebar extends it to $P_t = V_t + aQ_t + bQ_t\mathrm{Size}_t$ with $\Delta V_t = \lambda Q_t\mathrm{Size}_t + \varepsilon_t$: fixed and per-unit transitory costs $a$, $b$, trade size $\mathrm{Size}_t$, permanent impact $\lambda$ per signed unit, and other news $\varepsilon_t$.

6. **Transaction costs are signed differences from a benchmark, and the benchmark decides what is measured.**

   $$
   \text{cost} = \text{size} \times d \times (p - p_{\text{bench}}), \qquad \text{effective spread} = 2\,d\,(p - m_t)
   $$

   $d$ is $+1$ for a purchase and $-1$ for a sale, $p$ the trade price and $m_t$ the midpoint at the trade. A later midpoint gives the realized spread, the decision-time midpoint Perold's implementation shortfall. Effective minus realized spread is dealers' loss to informed traders. Benchmarks the order itself moves understate cost: a 4,000-share buy split across two quotes costs 5 cents a share against each trade's midpoint but 10 by implementation shortfall, which, data permitting, is best: unbiased and ungameable.

## Where to start

- **Chapter 14, Bid/Ask Spreads, with its appendix, and Chapter 13, Dealers:** how option market makers set quotes, and when paying their spread is worth it.
- **Chapter 4, Orders and Order Properties, and Section 14.4:** limit orders as options, for modelling fills on resting premium orders.
- **Chapter 20, Volatility, and Chapter 21's Glosten–Harris sidebar:** random walk plus transitory noise is a Kalman observation model for quoted premiums, with signed order flow as a regressor.
- **Chapter 21, Liquidity and Transaction Cost Measurement:** benchmarks and Table 21-1, for charging simulated fills honestly.
- **Chapter 22, Performance Evaluation and Prediction:** a 95 percent t-test detects 2 percent annual skill only 15 percent of the time from five years of monthly data, a warning for backtests.
- **Chapters 10–12:** whether a signal built on visible order flow can be front-run or faked.
