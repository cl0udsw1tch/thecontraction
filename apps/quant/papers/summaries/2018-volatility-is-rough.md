---
title: Volatility is Rough
year: 2018
basis: paper
---

Is volatility smooth, and does it have long memory? Using high-frequency volatility estimates for many assets, the authors find that log-volatility behaves like fractional Brownian motion with a Hurst exponent of $H \approx 0.1$, far rougher than Brownian motion, at every observable time scale. Their Rough Fractional Stochastic Volatility (RFSV) model fits the data, explains why standard tests find long memory that isn't there, and beats AR and HAR forecasts.

## Setting

The log-price $Y_t$ follows $dY_t = \mu_t\,dt + \sigma_t\,dW_t$, with drift $\mu_t$, Brownian motion $W_t$ and spot volatility $\sigma_t$. A fractional Brownian motion (fBM) $W^H_t$ with Hurst parameter $H \in (0,1)$ is a centred Gaussian process with stationary increments. For $q > 0$ and lag $\Delta \ge 0$ it satisfies

$$
\mathbb{E}\big[|W^H_{t+\Delta} - W^H_t|^q\big] = K_q\,\Delta^{qH},
$$

where $K_q$ is the $q$-th absolute moment of a standard normal. $H = 1/2$ is Brownian motion. $H > 1/2$ gives long memory, and $H < 1/2$ gives anti-correlated increments and rough paths.

Spot volatility is proxied once a day. DAX and Bund futures use one-hour integrated variance (2010 to 2014); the S&P 500, NASDAQ and other indices use whole-day 5-minute realized variance (2000 to 2014). Over $N$ observations spaced $\Delta$ apart, roughness is measured by

$$
m(q,\Delta) = \frac{1}{N}\sum_{k=1}^{N} \big|\log \sigma_{k\Delta} - \log \sigma_{(k-1)\Delta}\big|^q ,
$$

and $\zeta_q$ is the slope of $\log m(q,\Delta)$ against $\log\Delta$. Below, $\nu > 0$ is a volatility-of-volatility scale and $[0,T]$ is the observation window. $\alpha > 0$ is a mean-reversion rate and $m$ a long-run level.

## Key results

1. **Log-volatility increments scale like those of fBM, with a small exponent that does not depend on $q$.**

   $$
   \mathbb{E}\big[|\log\sigma_\Delta - \log\sigma_0|^q\big] = K_q\,\nu^q\,\Delta^{qH}, \qquad \zeta_q \approx qH .
   $$

   For each $q$ from 0.5 to 3, $\log m(q,\Delta)$ is linear in $\log\Delta$, with slope proportional to $q$. The estimates are $H = 0.125$ (DAX), 0.082 (Bund), 0.142 (S&P) and 0.139 (NASDAQ). Across other indices they range from about 0.06 to 0.2. The increments are close to Gaussian at every lag.

2. **RFSV makes log-volatility a fractional Ornstein–Uhlenbeck process with $H < 1/2$ and very slow mean reversion.**

   $$
   \sigma_t = e^{X_t}, \qquad X_t = \nu\int_{-\infty}^{t} e^{-\alpha(t-s)}\,dW^H_s + m, \qquad \alpha \ll 1/T .
   $$

   The process is stationary, yet as $\alpha \to 0$ it converges to scaled fBM on $[0,T]$: $\mathbb{E}\big[\sup_{t\le T}|X_t - X_0 - \nu W^H_t|\big] \to 0$. This is Comte and Renault's fractional stochastic volatility model with $H$ flipped. Their $H > 1/2$ gives long memory, but also an at-the-money skew that rises with maturity at short expiries, unlike real markets.

3. **Autocovariances are linear in $\Delta^{2H}$ rather than power laws, so the long memory that classical tests find is spurious.**

   $$
   \begin{aligned}
   \operatorname{Cov}[X_t, X_{t+\Delta}] &= \operatorname{Var}[X_t] - \tfrac12\,\nu^2\Delta^{2H} + o(1),\\
   \mathbb{E}[\sigma_{t+\Delta}\,\sigma_t] &\approx e^{2\mathbb{E}[X_t] + 2\operatorname{Var}[X_t]}\; e^{-\nu^2\Delta^{2H}/2},
   \end{aligned}
   $$

   with $o(1) \to 0$ as $\alpha \to 0$. On S&P data both are straight lines against $\Delta^{2H}$ (with $H = 0.14$), while the volatility autocovariance curves on a log-log plot. Yet standard long-memory tests react the same way to simulated RFSV paths as to real data. For example, the variance of integrated variance grows with a log-log slope of 1.86 in both, which would imply a power-law exponent of 0.14.

4. **The forecast of future log-variance is a kernel-weighted average of its past, and the kernel depends only on $H$.**

   $$
   \begin{aligned}
   \mathbb{E}\big[\log\sigma^2_{t+\Delta} \mid \mathcal{F}_t\big] &= \frac{\cos(H\pi)}{\pi}\,\Delta^{H+1/2}\int_{-\infty}^{t}\frac{\log\sigma^2_s}{(t-s+\Delta)(t-s)^{H+1/2}}\,ds,\\
   \widehat{\sigma^2_{t+\Delta}} &= \exp\Big\{\widehat{\log\sigma^2_{t+\Delta}} + 2c\,\nu^2\Delta^{2H}\Big\}, \qquad c = \frac{\Gamma(3/2-H)}{\Gamma(H+1/2)\,\Gamma(2-2H)} .
   \end{aligned}
   $$

   Here $\mathcal{F}_t$ is the information up to $t$ and $\Gamma$ is the gamma function. Line one is the exact fBM predictor for $H < 1/2$, applied to $\log\sigma^2_t \approx 2\nu W^H_t + C$ with $C$ constant. Line two adds the lognormal correction for the conditional variance. Across five indices at 1, 5 and 20 days, it beats AR(5), AR(10) and HAR in every log-variance case and in all but one variance case. The gap is widest at 20 days: for the S&P, the ratio of forecast MSE to the variance of log-variance is 0.606, against 0.656 for HAR and 0.764 for AR(5).

## Why it holds

Integrating by parts writes $X_t - X_0 - \nu W^H_t$ as integrals of $W^H$ against kernels proportional to $\nu\alpha$, and these vanish as $\alpha \to 0$. Two independent facts support a small $H$.

- **Option skew.** Fukasawa showed that fBM-driven volatility gives an at-the-money skew $\psi(\tau)$ (the slope of implied volatility in log-moneyness at maturity $\tau$) that scales like $\tau^{H-1/2}$. The S&P skew fits $\tau^{-0.4}$, which implies $H \approx 0.1$. Standard stochastic volatility models, with their flat short-maturity skew, miss this; the paper leaves pricing to later work.
- **Order flow.** Fitted Hawkes models of order flow are near-critical (algorithmic trading) with power-law tails (split large orders). Such processes scale to an integrated fractional process with $H < 1/2$, which volatility inherits through its link to cumulative order flow.

## In practice

- **Estimating $H$.** Regress $\log m(q,\Delta)$ on $\log\Delta$ for lags up to about 30 days, and check that $\zeta_q$ is linear in $q$. Proxies averaged over a window bias $H$ upward. In a simulation with true $H = 0.14$, a one-hour proxy gave 0.16 and whole-day realized variance gave 0.18. Estimates also drift between subsamples.
- **Forecasting.** Discretise the kernel over past daily log realized variance. The effective lookback grows with the horizon, about a week of history for a week-ahead forecast. One parameter serves every horizon, unlike AR and HAR.
- **Filtering.** The predictor is a Gaussian conditional mean with variance $4c\,\nu^2\Delta^{2H}$, which makes a natural horizon-dependent prior for Bayesian updates on log realized variance. fBM is not Markov, so a Kalman filter needs an approximation, such as several OU factors with widely spread speeds, plus an observation-noise term for the proxy.
