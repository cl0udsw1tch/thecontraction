---
title: A Simple Approximate Long-Memory Model of Realized Volatility
year: 2009
basis: paper
---

Can a short-memory model reproduce the slowly decaying persistence of volatility that motivates fractionally integrated models? Corsi shows that it can. If traders at daily, weekly and monthly horizons each create a volatility component, tomorrow's realized volatility becomes a linear regression on its daily, weekly and monthly averages. This Heterogeneous Autoregressive model (HAR-RV) is fitted by OLS, mimics long memory and fat tails, and forecasts about as well as ARFIMA.

## Setting

The log-price $p(t)$ follows $dp(t) = \mu(t)\,dt + \sigma(t)\,dW(t)$, with drift $\mu(t)$, Brownian motion $W(t)$, and volatility $\sigma(t)$ independent of $W$. Day $t$ covers $[t-1d,\,t]$, where $1d$ is one trading day, and its integrated volatility is $\sigma^{(d)}_t = \big(\int_{t-1d}^{t}\sigma^2(\omega)\,d\omega\big)^{1/2}$. Take $M$ intraday returns $r_{t-j\cdot\Delta}$ at spacing $\Delta = 1d/M$. Daily realized volatility, a square root rather than a variance, is

$$
RV^{(d)}_t = \sqrt{\sum_{j=0}^{M-1} r^2_{t-j\cdot\Delta}} .
$$

Weekly $RV^{(w)}_t$ averages the last 5 daily values, and monthly $RV^{(m)}_t$ the last 22. The latent partial volatilities $\tilde\sigma^{(d)}$, $\tilde\sigma^{(w)}$ and $\tilde\sigma^{(m)}$ belong to three classes of trader. Subscripts $t+1d$, $t+1w$ and $t+1m$ mean one day, week and month ahead, and $\mathbb{E}_t$ is expectation given information at $t$. The terms $c$, $\phi$, $\gamma$ and $\beta$ are coefficients, and $\tilde\omega$ and $\omega$ are zero-mean shocks. The data are tick-level USD/CHF (1989 to 2003), S&P 500 futures (1990 to 2007) and 30-year Treasury bond futures (1990 to 2003), with realized volatility from the two-scales estimator.

## Key results

1. **A cascade of three partial volatilities reduces to a regression of daily realized volatility on three regressors.**

   $$
   \begin{aligned}
   \tilde\sigma^{(m)}_{t+1m} &= c^{(m)} + \phi^{(m)} RV^{(m)}_t + \tilde\omega^{(m)}_{t+1m},\\
   \tilde\sigma^{(w)}_{t+1w} &= c^{(w)} + \phi^{(w)} RV^{(w)}_t + \gamma^{(w)}\,\mathbb{E}_t\big[\tilde\sigma^{(m)}_{t+1m}\big] + \tilde\omega^{(w)}_{t+1w},\\
   \tilde\sigma^{(d)}_{t+1d} &= c^{(d)} + \phi^{(d)} RV^{(d)}_t + \gamma^{(d)}\,\mathbb{E}_t\big[\tilde\sigma^{(w)}_{t+1w}\big] + \tilde\omega^{(d)}_{t+1d},\\
   RV^{(d)}_{t+1d} &= c + \beta^{(d)} RV^{(d)}_t + \beta^{(w)} RV^{(w)}_t + \beta^{(m)} RV^{(m)}_t + \omega_{t+1d}.
   \end{aligned}
   $$

   Each component reacts to realized volatility at its own horizon and to expected volatility at the next longer one. Influence runs only from long to short horizons, reflecting evidence that coarse volatility predicts fine volatility better than the reverse. Since the daily component is the true volatility, $\tilde\sigma^{(d)}_t = \sigma^{(d)}_t$, substituting upward and replacing latent volatility with realized volatility gives the last line: the HAR(3)-RV regression. Its error $\omega_{t+1d}$ also absorbs the measurement gap between realized and latent volatility.

2. **Written out, HAR is an AR(22) whose lag weights $a_k$ form a three-step function, and these restrictions cost little.**

   $$
   a_k = \beta^{(d)}\,\mathbf{1}\{k=1\} + \frac{\beta^{(w)}}{5}\,\mathbf{1}\{k\le 5\} + \frac{\beta^{(m)}}{22}, \qquad k = 1,\dots,22 ,
   $$

   where $a_k$ weights $RV^{(d)}_{t-(k-1)d}$ and $\mathbf{1}$ is an indicator. Three parameters govern 22 lags. Tested against an unrestricted AR(22), an F-test rejects the 19 restrictions for all three series, with statistics of 2.80, 3.50 and 4.59 against 1% critical values near 1.91. That is unsurprising with so many restrictions and observations; the BIC still prefers HAR for every series, and the AIC is roughly a tie.

3. **HAR is formally short memory, yet over observable horizons it reproduces long memory and fat tails.**

   $$
   r_t = \sigma^{(d)}_t\,\epsilon_t, \qquad \epsilon_t \sim \mathrm{NID}(0,1), \qquad \big(\beta^{(d)},\beta^{(w)},\beta^{(m)}\big) = (0.36,\ 0.28,\ 0.28) .
   $$

   In a simulation run in two-hour steps for about 600 years with these calibrated weights, the autocorrelation of daily realized volatility tracks that of USD/CHF beyond 100 lags. Partial autocorrelations, the realized-volatility distribution and periodograms also match. Return kurtosis falls with aggregation, as in the data: 4.89, 3.90 and 3.50 (daily, weekly, monthly) in simulation, against 4.74, 3.82 and 3.24 for USD/CHF.

4. **Estimated by OLS, HAR beats short-memory benchmarks out of sample and matches ARFIMA.**

   $$
   \widehat{RV}^{(d)}_{t+1d} = 0.781 + 0.372\,RV^{(d)}_t + 0.343\,RV^{(w)}_t + 0.224\,RV^{(m)}_t \qquad \text{(S\&P 500 futures)}
   $$

   Newey–West t-statistics make all three terms highly significant for the S&P and USD/CHF, and the weights fall as the horizon lengthens. For T-bond futures the daily weight (0.039) is insignificant, which Corsi puts down to noise in daily realized volatility. Re-estimated daily on a 1,000-day rolling window, HAR beats AR(1) and AR(3) out of sample at one day, one week and two weeks, and matches ARFIMA(5,d,0). For the S&P, the Mincer–Zarnowitz $R^2$ (realized volatility regressed on the forecast) is 0.696, 0.698 and 0.627 at the three horizons, against 0.651, 0.678 and 0.633 for ARFIMA. ARFIMA's $d$ was fitted on the full sample, which flatters it.

## Why it holds

HAR is short memory, so its autocorrelation eventually decays exponentially. But a few AR(1)-like components on well-separated time scales give an autocorrelation hard to tell from a hyperbola over lags short relative to the slowest component's half-life. Granger showed that infinitely many short-memory components give true long memory, and LeBaron showed that three already mimic it. HAR fixes the three scales from market structure rather than estimating them. Its regressors are observed, so OLS suffices and no filtering is needed.

## In practice

- **Implementation.** HAR takes a few lines of OLS and is cheap to refit on rolling windows. The residuals are heteroskedastic, so use robust standard errors. Modelling log realized volatility keeps forecasts positive. Corsi suggests extensions as extra regressors, such as jumps and leverage via lagged returns.
- **State-space view.** Corsi places the cascade in the hidden-Markov family, with realized volatility as a noisy reading of latent volatility. A Kalman filter on that structure would down-weight noisy days and give forecast variances as well as point forecasts. The T-bond result suggests this matters.
- **Options.** Comparing a HAR forecast of realized volatility over an option's life with implied volatility gives a simple volatility-risk-premium signal, provided both sides use the same units (volatility or variance).
