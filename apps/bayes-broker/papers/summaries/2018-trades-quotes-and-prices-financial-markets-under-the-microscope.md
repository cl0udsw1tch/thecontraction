---
title: Trades, Quotes and Prices: Financial Markets Under the Microscope
year: 2018
basis: secondary
---

In this book, Bouchaud, Bonart, Donier and Gould build price formation from the bottom up. They start from single orders in the limit order book and work toward impact, volatility and market stability. The style is narrative and data-first, with modest mathematics and the technical asides set apart, and almost every model is tested on NASDAQ order-book data. It belongs in this library because its central objects (persistent order flow, transient and square-root impact, self-exciting activity and the economics of the spread) are what any high-frequency model of option premiums and their underlying has to respect.

## Scope

The 22 chapters fall into nine parts:

- how and why prices move: the ecology of traders and market-makers, and an informal primer on the statistics of price changes
- limit order books, first their mechanics and empirical regularities (spreads, intraday patterns, order sizes, tick-size effects), then models: single queues, the race between the best queues of large-tick stocks, and the zero-intelligence Santa Fe model
- clustering: Hawkes processes and the long memory of order signs
- price impact of single market orders and of metaorders
- the propagator model and its generalizations to several event types
- adverse selection and liquidity provision: the Kyle model, the determinants of the bid–ask spread, and whether market-making pays
- latent liquidity, from Walrasian auctions to a reaction–diffusion model of the continuous double auction, and how much information prices carry
- optimal execution, market fairness and stability

Each chapter ends with take-home messages and further reading, and readers can download a matching LOBSTER data set. The publisher's preview, used here, holds the front matter, Chapter 1 and the start of Chapter 2. Results 1 and 2 were checked against it; the rest are the book's well-known results.

## Key results

1. **Bachelier's first law, corrected for correlated returns, gives the volatility signature plot.**

   $$
   \mathcal{V}(\tau) = \mathbb{E}\big[(p_{t+\tau}-p_t)^2\big] = D\tau, \qquad \sigma^2(\tau) = \sigma_r^2\left[1 + 2\sum_{u=1}^{\tau}\Big(1-\frac{u}{\tau}\Big) C_r(u)\right]
   $$

   Here $p_t$ is the price, $\sigma^2(\tau) = \mathcal{V}(\tau)/(\tau\bar p^2)$ is the per-step variance seen when sampling every $\tau$ steps, and $C_r$ is the autocorrelation of one-step returns with variance $\sigma_r^2$. Trends make $\sigma(\tau)$ rise with $\tau$, and mean reversion makes it fall. For $C_r(u) = \rho^u$ the ratio $\sigma^2(\tau)/\sigma_r^2$ tends to $(1+\rho)/(1-\rho)$. Autocorrelated pricing noise adds a term proportional to $(1 - e^{-\tau/\tau_\eta})/\tau$, which looks like mean reversion. The E-mini's signature plot is nearly flat from one second to about 20 trading days.

2. **Market-making pays only if the half-spread exceeds the long-run impact of a trade, and its returns are negatively skewed like those from selling insurance.**

   $$
   \mathcal{R}_\infty = \mathbb{E}\big[\varepsilon\,(m_\infty - m)\big] > 0, \qquad \text{mean gain per trade} = \frac{s}{2} - \mathcal{R}_\infty
   $$

   Here $m$ is the mid-price, $s$ the spread and $\varepsilon = \pm 1$ the trade sign. If a fraction $\phi$ of trades is informed and foresees a jump $\pm J$, then $\mathcal{R}_\infty = \phi J$, and breaking even requires $s = 2\phi J$. The gain per trade then has skewness $-\phi^{-1/2}$, so the rarer informed trades are, the more extreme the losses. The authors argue that this keeps revealed liquidity thin and forces large orders to be split.

3. **Order signs have long memory, which order splitting can generate.**

   $$
   C(\ell) = \mathbb{E}[\varepsilon_t\,\varepsilon_{t+\ell}] \simeq \frac{c_\infty}{\ell^{\gamma}}, \quad 0 < \gamma < 1, \qquad \mathbb{P}(L \ge \ell) \sim \ell^{-\alpha} \;\Longrightarrow\; \gamma = \alpha - 1
   $$

   The second relation is the Lillo–Mike–Farmer mechanism. Metaorders of $L$ child orders, with tail exponent $1 < \alpha < 2$, are executed as runs of same-sign trades. The sign autocorrelation inherits a power law that sums to infinity.

4. **The propagator model reconciles persistent order flow with unpredictable prices, through impact that decays as a power law.**

   $$
   m_t = m_{-\infty} + \sum_{t' < t}\Big[G(t-t')\,\varepsilon_{t'} + \xi_{t'}\Big], \qquad G(\ell) \sim \ell^{-\beta}, \qquad \beta_c = \frac{1-\gamma}{2}
   $$

   $G$ is the propagator, the lingering effect of one market order after $\ell$ trades, and $\xi$ collects price changes not caused by trades. If impact were permanent, correlated signs would make prices trend. Prices diffuse only at the critical decay exponent $\beta_c$. An equivalent history-dependent form moves the price by the surprise in each trade sign, the part not predictable from past signs.

5. **Metaorder impact grows as the square root of size, which a linear latent order book explains.**

   $$
   \mathcal{I}(Q) \approx Y\,\sigma_D\sqrt{\frac{Q}{V_D}}, \qquad Q = \int_0^{\Delta} \mathcal{L}\,x\,dx \;\Longrightarrow\; \Delta = \sqrt{\frac{2Q}{\mathcal{L}}}
   $$

   $Q$ is the metaorder volume, $V_D$ the daily volume, $\sigma_D$ the daily volatility, and $Y$ a constant of order one. The law is concave and depends little on how fast the order is executed. In the meso-scale chapters, latent supply and demand vanish linearly near the price, with density $\mathcal{L}|x|$. Consuming $Q$ then moves the price by $\Delta$, and matching the two forms gives $\mathcal{L} \propto V_D/\sigma_D^2$.

6. **Market activity excites itself, and fitted Hawkes processes sit near criticality.**

   $$
   \lambda_t = \mu + \sum_{t_i < t}\phi(t-t_i), \qquad n = \int_0^\infty \phi(\tau)\,d\tau, \qquad \bar\lambda = \frac{\mu}{1-n}
   $$

   $\mu$ is the exogenous event rate, $\phi$ the triggering kernel, and $n$ the branching ratio. Only a fraction $1-n$ of events is exogenous. Calibrated kernels decay slowly and give $n$ close to one, so most activity is generated by the market itself rather than by news.

## Where to start

- **Chapters 1 and 2:** the signature plot and the noise model decide the sampling interval and the observation noise for a Kalman filter on option mid-quotes or the underlying. The market-making toy model frames option spreads.
- **Chapters 10, 11 and 13:** sign persistence, single-trade impact and the propagator. An order-flow signal must beat its own impact, and the propagator is a linear filter that fits a state-space model.
- **Chapter 12:** the square-root law, as a cost model for sizing option positions and delta hedges.
- **Chapter 9:** Hawkes intensities as an activity state that tracks short-term variance.
- **Chapters 16 and 17:** when quoting inside an option's spread pays, by comparing $s/2$ with $\mathcal{R}_\infty$.
