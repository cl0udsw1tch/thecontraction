---
title: A Simple Implicit Measure of the Effective Bid-Ask Spread in an Efficient Market
year: 1984
basis: paper
---

Roll asks whether the effective bid-ask spread can be recovered from transaction prices alone, without quote data. It can: if the underlying value follows a random walk and trades land at random on the bid or the ask, the bounce between them makes successive price changes negatively autocorrelated, and the spread equals twice the square root of minus that autocovariance. On NYSE and AMEX stocks the estimate falls sharply with firm size, as a spread should, but daily and weekly data give very different levels.

## Setting

A security has an unobserved value $p^*_t$, the midpoint of the spread, which moves only on news, so its changes are serially uncorrelated (market efficiency). Trades happen at a constant dollar spread $s$ around the value, each at the bid or the ask with equal probability, independently of earlier trades and of news. The observed price change splits into two parts,

$$
\Delta \hat p_t = \Delta p^*_t + \Delta p_t,
$$

where $\Delta p^*_t$ is the news-driven change in value and $\Delta p_t$ is the bid-ask component, taking values in $\{-s, 0, +s\}$. Price changes are also assumed stationary over short windows. The $s$ recovered is the effective spread traders actually pay, which can be narrower than the quoted one.

## Key results

1. **Bid-ask bounce gives a negative autocovariance equal to minus the squared half-spread.**

   $$
   \operatorname{Cov}(\Delta p_t, \Delta p_{t+1}) = -\frac{s^2}{4} \quad\Longrightarrow\quad s = 2\sqrt{-\operatorname{Cov}(\Delta p_t, \Delta p_{t+1})}
   $$

   Without news, a price that has just risen went from bid to ask, so next it can only stay or fall. The bounce component alone has variance $s^2/2$ and autocorrelation $-1/2$. Observed autocorrelations are far smaller because news dominates the variance, so the spread should be read off the covariance, not correlations or variances.

2. **News, the sampling interval and a varying spread leave the formula intact.** If $\operatorname{Cov}(\Delta p^*_t, \Delta p^*_{t-j}) = 0$ for $j \neq 0$ and $\operatorname{Cov}(\Delta p^*_t, \Delta p_{t-j}) = 0$ for all $j$, then

   $$
   \operatorname{Cov}(\Delta \hat p_t, \Delta \hat p_{t-1}) = \operatorname{Cov}(\Delta p_t, \Delta p_{t-1}) = -\frac{s^2}{4}.
   $$

   Over intervals of $N$ periods the expected covariance is still $-s^2/4$, since the price still ends each interval at the bid or the ask, so daily and weekly data should agree. If the spread widens or narrows with the size but not the sign of news, the covariance becomes $-\bar s^2/4$, where $\bar s^2$ is the average squared spread over the sample.

3. **The implied spread falls strongly with firm size, but daily and weekly estimates disagree.** For each stock $j$ and year $t$ in CRSP daily data (NYSE and AMEX, 1963 to 1982), the percentage spread is estimated from the serial covariance of returns $\hat c_{j,t}$ as

   $$
   \hat s_{j,t} = 200\sqrt{-\hat c_{j,t}},
   $$

   and regressed each year on the log of prior year-end market value. The 20 yearly slopes average −0.442 (t = −8.60) with daily returns and −0.495 (t = −12.6) with weekly returns. The mean spread is 0.298 percent from daily returns but 1.74 percent from weekly returns, about six times larger, and a paired test finds the gap significant in every year. Since efficiency implies the interval should not matter, Roll reads the gap as mild inefficiency or very short-run nonstationarity in expected returns.

4. **The estimator is biased downward in small samples, but only slightly.** Because of Jensen's inequality,

   $$
   E(\hat s) \approx s\left[1 - \frac{(\eta - 3) + 7}{8(n-1)}\right],
   $$

   where $n$ is the number of price changes and $\eta$ their kurtosis. With $\eta = 6$ the bias is about 2 percent at $n = 60$, about 0.5 percent at $n = 250$ (a year of daily data) and up to about 6 percent at the 21-observation minimum.

## Why it holds

Write each trade price as value plus a half-spread times a random trade sign, $p_t = p^*_t + \tfrac{s}{2}q_t$, with $q_t = \pm 1$ independent and equally likely. Roll works with the equivalent joint probability table of successive changes. Then $\Delta p_t = \Delta p^*_t + \tfrac{s}{2}(q_t - q_{t-1})$, and consecutive bounce terms share $q_t$ with opposite signs:

$$
\operatorname{Cov}(\Delta p_t, \Delta p_{t+1}) = \frac{s^2}{4}\operatorname{Cov}(q_t - q_{t-1},\; q_{t+1} - q_t) = -\frac{s^2}{4}\operatorname{Var}(q_t) = -\frac{s^2}{4}.
$$

The news terms are uncorrelated with one another and with the trade signs, so they add variance but no covariance.

## In practice

- **Noise in realized volatility:** the bounce adds about $s^2/2$ to the expected squared price change at every sampling interval, however short. Realized variance from 1-minute or 30-second prices is therefore inflated in proportion to the number of intervals; first-order autocovariance corrections use the same negative covariance to remove the bias.
- **Kalman filtering:** the model is a local-level state-space model, a random-walk efficient price observed with independent noise of variance $s^2/4$. A Kalman filter fitted to trade prices estimates that noise variance directly, and Roll's estimator is the method-of-moments version of the same quantity.
- **Execution costs:** without quote data, $\hat s/2$ is a cheap per-trade cost estimate. The square root fails when the sample autocovariance is positive, as for 24,358 of 47,414 daily stock-year estimates (Roll kept the sign, reporting negative spreads), so implementations need a rule for that case.
- **Caveats:** other sources of serial dependence, such as varying expected returns, persistent order flow or spreads that react to the direction of news, contaminate the estimate. Given the sixfold daily-versus-weekly gap, report the sampling interval with any estimate.
