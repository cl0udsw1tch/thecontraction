---
title: Market Intraday Momentum
year: 2018
basis: secondary
---

Does the market's early move on a given day say anything about how that day ends? Gao, Han, Li and Zhou find that it does. The S&P 500 ETF's first half-hour return, measured from the previous day's close, positively predicts its last half-hour return, and the second-to-last half hour adds predictive power of its own. The authors call this market intraday momentum. It is stronger on turbulent days, supports a simple timing strategy, and is attributed to infrequent portfolio rebalancing and to informed traders who act late in the day.

## Setting

The main data are intraday prices of SPY, the S&P 500 ETF, from 1993 to 2013. The analysis is repeated on other heavily traded domestic and international ETFs. The regular session (9:30 to 16:00 Eastern time) is split into 13 half-hour intervals indexed by $j = 1,\dots,13$. With $p_{j,t}$ the price at the end of interval $j$ on day $t$, the half-hour returns are

$$
r_{j,t} = \frac{p_{j,t}}{p_{j-1,t}} - 1, \qquad p_{0,t} = p_{13,t-1}.
$$

Because $p_{0,t}$ is the previous day's close, the first return $r_{1,t}$ covers the overnight move plus the first 30 minutes of trading. The forecast target is the last half-hour return $r_{13,t}$ (15:30–16:00). The second predictor is the second-to-last half-hour return $r_{12,t}$ (15:00–15:30).

## Key results

1. **The first half-hour return positively and significantly predicts the last half-hour return.**

$$
r_{13,t} = \alpha + \beta_1 r_{1,t} + \epsilon_t, \qquad \beta_1 > 0
$$

The slope $\beta_1 = \operatorname{Cov}(r_{1,t}, r_{13,t})/\operatorname{Var}(r_{1,t})$ is positive and statistically significant. A market that has risen from yesterday's close through 10:00 tends to keep rising into the close, and a falling market tends to keep falling. Among the day's half-hour returns, $r_{1,t}$ is the strongest predictor of $r_{13,t}$. As with any short-horizon return forecast, most of the variation in $r_{13,t}$ remains unexplained.

2. **The second-to-last half-hour return adds predictive power of its own.**

$$
r_{13,t} = \alpha + \beta_1 r_{1,t} + \beta_{12}\, r_{12,t} + \epsilon_t, \qquad \beta_1 > 0, \quad \beta_{12} > 0
$$

$r_{12,t}$ is the next-strongest predictor after $r_{1,t}$, and both slopes stay positive and significant when estimated together. So the move just before the final half hour is not a proxy for the morning move.

3. **Predictability is stronger when information flow and trading activity are high.**

$$
r_{13,t} = \alpha^{(g)} + \beta_1^{(g)} r_{1,t} + \epsilon_t, \qquad t \in g
$$

Estimating the regression separately within groups of days $g$ shows stronger predictability on more volatile days and higher-volume days. It is also stronger in recessions and on days with major macroeconomic news releases.

4. **A sign-based timing rule turns the forecast into a trading strategy.**

$$
\begin{aligned}
\eta_t(r_1) &= \operatorname{sign}(r_{1,t})\, r_{13,t}, \\
\eta_t(r_1, r_{12}) &= \begin{cases} r_{13,t} & \text{if } r_{1,t} > 0 \text{ and } r_{12,t} > 0, \\ -r_{13,t} & \text{if } r_{1,t} < 0 \text{ and } r_{12,t} < 0, \\ 0 & \text{otherwise.} \end{cases}
\end{aligned}
$$

The basic strategy goes long the ETF at 15:30 if the market is up since yesterday's close as of 10:00, and short if it is down. It closes at 16:00, so $\eta_t$ is its daily return. The variant trades only when the first and second-to-last half-hour signals agree. The timing returns are positive and statistically significant.

## Why it holds

The authors offer two explanations. Both rely on the U-shaped intraday volume pattern, in which trading clusters near the open and the close.

- **Infrequent rebalancing** (following Bogousslavsky, 2016). Some institutions rebalance near the open and others wait until the close. If both groups react to the same overnight or early news, order flow at the two ends of the day has the same sign.
- **Late-informed trading.** Some traders receive or process information late and trade near the close, where liquidity is deep. Their trades push prices further in the direction early trading started.

A stylized illustration, not the paper's own model, shows why either story produces a positive slope. Let news create demand $s_t$, with a fraction $\theta$ traded early and $1-\theta$ late at linear price impact $\lambda$, plus independent noise $u$:

$$
r_{1,t} = \lambda\theta s_t + u_{1,t}, \quad r_{13,t} = \lambda(1-\theta)s_t + u_{13,t} \quad\Rightarrow\quad \operatorname{Cov}(r_{1,t}, r_{13,t}) = \lambda^2\theta(1-\theta)\operatorname{Var}(s_t) > 0.
$$

## In practice

- Treat the signal as conditioning information rather than standalone alpha. Each day's forecast is weak, and the edge is concentrated on volatile, high-volume days. In a Bayesian or Kalman setup, $\beta_1$ can be a time-varying state whose prior depends on early-day volatility.
- For execution, the sign of the move since the prior close is a hint about the closing drift for desks that must trade index exposure into the close, for example through market-on-close orders or end-of-day hedges.
- Later evidence refines the result. Baltussen, Da, Lammers and Martens (2021) study more than 60 equity, bond, commodity and currency futures from 1974 to 2020. They find that the whole rest-of-day return, from the previous close to 30 minutes before the close, predicts the last half hour better than the first half-hour return alone. They also find that the predictive power of the second-to-last half hour does not carry over to commodities and currencies. They link the effect to gamma hedging by option market makers and leveraged ETFs, and they find that it partly reverses over the following days. For options research, dealer gamma positioning is therefore a natural conditioning variable.
- The strategy makes two trades in a 30-minute window every day, so spreads and market impact matter. The original sample ends in 2013, so the effect may have weakened since publication.
