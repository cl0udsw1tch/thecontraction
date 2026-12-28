---
title: The Econometrics of Financial Markets
year: 1997
basis: paper
---

Campbell, Lo and MacKinlay's graduate text teaches the econometric methods of empirical finance and surveys the evidence they produced. Each topic moves from a statistical model of returns to the economic model that restricts it, deriving every test. Nearly all the data are from US markets. For this library it is the reference for variance-ratio tests, bid–ask noise, sampling error in option prices and GARCH volatility forecasts.

## Scope

Twelve chapters and an appendix on instrumental variables, GMM and maximum likelihood. After an introduction to returns and market efficiency:

- **Chapters 2–3:** random-walk tests (autocorrelations, portmanteau statistics, variance ratios, long-horizon returns, long-range dependence, unit roots); nonsynchronous trading, the bid–ask spread and transactions data.
- **Chapters 4–6:** event studies; the CAPM and multifactor models.
- **Chapters 7–8:** present-value relations; stochastic discount factors and consumption-based models.
- **Chapter 9:** Black–Scholes and martingale pricing, parameter estimation, implied and stochastic volatility, Monte Carlo.
- **Chapters 10–11:** the term structure and affine-yield models.
- **Chapter 12:** nonlinear models, GARCH, kernel regression, neural networks and data snooping.

It omits Bayesian analysis and frequency-domain methods, and says little about non-US markets (Section 1.1).

## Key results

1. **The variance ratio is a weighted sum of autocorrelations. Its null distribution is known, and there is a heteroskedasticity-consistent version.**

   $$
   \begin{aligned}
   \mathrm{VR}(q) &\equiv \frac{\mathrm{Var}[r_t(q)]}{q\cdot\mathrm{Var}[r_t]} = 1 + 2\sum_{k=1}^{q-1}\Big(1-\frac{k}{q}\Big)\rho(k),\\
   \sqrt{nq}\,\big(\overline{\mathrm{VR}}(q)-1\big) &\overset{a}{\sim} \mathcal{N}\Big(0,\ \frac{2(2q-1)(q-1)}{3q}\Big), \qquad \psi^*(q) = \frac{\sqrt{nq}\,\big(\overline{\mathrm{VR}}(q)-1\big)}{\sqrt{\hat\theta}} \overset{a}{\sim} \mathcal{N}(0,1).
   \end{aligned}
   $$

   Here $r_t = p_t - p_{t-1}$ is the log return, $r_t(q) = r_t + \dots + r_{t-q+1}$, and $\rho(k)$ is the lag-$k$ autocorrelation. From $nq+1$ log prices, $\overline{\mathrm{VR}}(q)$ divides an unbiased per-period variance from overlapping $q$-period returns by one from single-period returns. $\overset{a}{\sim}$ means "asymptotically distributed as". The middle distribution assumes IID increments. If increments are uncorrelated but heteroskedastic, use $\hat\theta(q) = 4\sum_{k=1}^{q-1}(1-k/q)^2\hat\delta_k$, where $\hat\delta_k$ is a heteroskedasticity-consistent estimate of the variance of $\hat\rho(k)$.

2. **Bid–ask bounce makes successive price changes negatively correlated, and that covariance identifies the spread (Roll's model).**

   $$
   \begin{aligned}
   P_t &= P_t^* + I_t\frac{s}{2}, \qquad \mathrm{Cov}[\Delta P_{t-1},\Delta P_t] = -\frac{s^2}{4}, \qquad s = 2\sqrt{-\mathrm{Cov}[\Delta P_{t-1},\Delta P_t]},\\
   \mathrm{Corr}[\Delta P_{t-1},\Delta P_t] &= -\frac{s^2/4}{(s^2/2)+\sigma^2(\Delta P^*)} \le 0 .
   \end{aligned}
   $$

   Here $P_t$ is the trade price, $P_t^*$ the fundamental value and $s$ the spread. $I_t$ is IID, $+1$ (a buyer-initiated trade at the ask) or $-1$ (a seller-initiated trade at the bid) with probability one half each. If $P_t^*$ is fixed, the autocorrelation is $-1/2$ at lag one and zero at longer lags. If $P_t^*$ has uncorrelated increments of variance $\sigma^2(\Delta P^*)$, independent of $I_t$, the covariance stays the same. A positive sample autocovariance, which Section 3.4.2 reads as misspecification, broke about half of Roll's own estimates.

3. **An event study's abnormal returns are market-model residuals, and their cumulated average gives an asymptotically normal test.**

   $$
   \begin{aligned}
   \hat{\boldsymbol\epsilon}^*_i &= \mathbf{R}^*_i - \hat\alpha_i\boldsymbol\iota - \hat\beta_i\mathbf{R}^*_m, \qquad \mathbf{V}_i = \mathbf{I}\sigma^2_{\epsilon_i} + \mathbf{X}^*_i(\mathbf{X}_i'\mathbf{X}_i)^{-1}\mathbf{X}^{*\prime}_i\sigma^2_{\epsilon_i}, \qquad \widehat{\mathrm{CAR}}_i(\tau_1,\tau_2) = \boldsymbol\gamma'\hat{\boldsymbol\epsilon}^*_i,\\
   J_1 &= \frac{\overline{\mathrm{CAR}}(\tau_1,\tau_2)}{\big[\hat{\bar\sigma}^2(\tau_1,\tau_2)\big]^{1/2}} \overset{a}{\sim} \mathcal{N}(0,1), \qquad \hat{\bar\sigma}^2(\tau_1,\tau_2) = \frac{1}{N^2}\sum_{i=1}^{N}\hat\sigma_i^2(\tau_1,\tau_2), \qquad \sigma_i^2(\tau_1,\tau_2) = \boldsymbol\gamma'\mathbf{V}_i\boldsymbol\gamma .
   \end{aligned}
   $$

   Here $\mathbf{R}^*_i$ and $\mathbf{R}^*_m$ are the event-window returns of firm $i$ and of the market. $\hat\alpha_i$ and $\hat\beta_i$ are OLS estimates from an earlier window of $L_1$ periods, with regressors $\mathbf{X}_i$ there and $\mathbf{X}^*_i$ in the event window, and residual variance $\sigma^2_{\epsilon_i}$. The second term of $\mathbf{V}_i$ is estimation error, which vanishes as $L_1$ grows. $\boldsymbol\iota$ is a vector of ones, $\boldsymbol\gamma$ selects periods $\tau_1$ to $\tau_2$, and $\overline{\mathrm{CAR}}$ averages over $N$ events whose windows don't overlap.

4. **The Sharpe–Lintner CAPM sets the market-model intercepts to zero, and the joint test of this has an exact F distribution.**

   $$
   \begin{aligned}
   \mathbf{Z}_t &= \boldsymbol\alpha + \boldsymbol\beta Z_{mt} + \boldsymbol\epsilon_t,\\
   J_1 &= \frac{T-N-1}{N}\left[1+\frac{\hat\mu_m^2}{\hat\sigma_m^2}\right]^{-1}\hat{\boldsymbol\alpha}'\hat{\boldsymbol\Sigma}^{-1}\hat{\boldsymbol\alpha} = \frac{T-N-1}{N}\,\frac{\hat\mu_q^2/\hat\sigma_q^2 - \hat\mu_m^2/\hat\sigma_m^2}{1+\hat\mu_m^2/\hat\sigma_m^2} \sim F_{N,\,T-N-1}.
   \end{aligned}
   $$

   Here $\mathbf{Z}_t$ holds the excess returns of $N$ assets, $Z_{mt}$ is the market's excess return, $\boldsymbol\beta$ holds the betas, and $\boldsymbol\epsilon_t$ has covariance $\boldsymbol\Sigma$. Over $T$ periods, $\hat{\boldsymbol\alpha}$ and $\hat{\boldsymbol\Sigma}$ are maximum-likelihood estimates, and $\hat\mu_m$ and $\hat\sigma_m^2$ are the sample mean and variance of $Z_{mt}$. Under the null the F distribution is exact for IID jointly normal returns (Gibbons, Ross and Shanken 1989). In the second form $q$ is the ex post tangency portfolio of the assets and market, so $J_1$ compares squared Sharpe ratios.

5. **Log-linearizing the return identity shows that prices must forecast future dividends, future returns, or both.**

   $$
   \begin{aligned}
   r_{t+1} &\approx k + \rho\,p_{t+1} + (1-\rho)\,d_{t+1} - p_t,\\
   p_t &= \frac{k}{1-\rho} + \mathrm{E}_t\Big[\sum_{j=0}^{\infty}\rho^j\big[(1-\rho)\,d_{t+1+j} - r_{t+1+j}\big]\Big].
   \end{aligned}
   $$

   Here $p_t$, $d_t$ and $r_{t+1}$ are the log price, log dividend and log return. $\rho \equiv 1/(1+\exp(\overline{d-p}))$, where $\overline{d-p}$ is the average log dividend–price ratio, and $k \equiv -\log(\rho) - (1-\rho)\log(1/\rho - 1)$. The second line solves the first forward, imposing $\lim_{j\to\infty}\rho^j p_{t+j} = 0$, which rules out rational bubbles. The same algebra splits an unexpected return into news about dividends minus news about returns.

6. **Volatility estimated from returns carries sampling error into the option price, and the delta method measures it.**

   $$
   \mathrm{Var}[\hat\alpha] \overset{a}{\approx} \frac{\sigma^2}{T}, \qquad \mathrm{Var}[\hat\sigma^2] \overset{a}{\approx} \frac{2\sigma^4}{n}, \qquad \sqrt{n}\,(\hat G - G) \overset{a}{\sim} \mathcal{N}(0, V_f), \qquad V_f \equiv \frac{T-t}{2}\,P^2(t)\,\sigma^2\,\phi^2(d_1).
   $$

   The stock follows geometric Brownian motion with drift $\mu$ and volatility $\sigma$, so its log price has drift $\alpha = \mu - \sigma^2/2$. $\hat\alpha$ and $\hat\sigma^2$ are maximum-likelihood estimates from $n$ log returns spanning $T = nh$, where $h$ is the sampling interval. Finer sampling within a fixed span improves $\hat\sigma^2$ but not $\hat\alpha$. $\hat G$ is the Black–Scholes call price at $\hat\sigma^2$ and $P(t)$ the stock price. In $V_f$, $T-t$ is the time to maturity, $\phi$ the standard normal density and $d_1$ the usual Black–Scholes argument. The general form is $V_f = (\partial G/\partial\boldsymbol\theta)'\mathcal{I}^{-1}(\boldsymbol\theta)(\partial G/\partial\boldsymbol\theta)$, where $\mathcal{I}$ is the information matrix, and it covers the Greeks too. Section 9.3.5 notes that implied volatility adds nothing beyond the prices it is inverted from.

7. **GARCH(1,1) volatility forecasts revert geometrically to the unconditional variance.**

   $$
   \sigma_t^2 = \omega + \beta\sigma_{t-1}^2 + \alpha\eta_t^2, \qquad \mathrm{E}_t[\sigma_{t+j}^2] = (\alpha+\beta)^j\Big(\sigma_t^2 - \frac{\omega}{1-\alpha-\beta}\Big) + \frac{\omega}{1-\alpha-\beta}.
   $$

   Here $\eta_{t+1} = \sigma_t\epsilon_{t+1}$ is a return innovation, $\epsilon_{t+1}$ is IID standard normal, and $\sigma_t^2$ is the variance of $\eta_{t+1}$ given time-$t$ information. $\alpha$ sets how much of a volatility shock feeds into the next period, and $\alpha+\beta$ sets how fast it decays. When $\alpha+\beta<1$, with $\omega \ge 0$, the unconditional variance is $\omega/(1-\alpha-\beta)$. If $\alpha+\beta=1$ (IGARCH), then $\mathrm{E}_t[\sigma_{t+j}^2] = \sigma_t^2 + j\omega$, so shocks never decay. Time-varying variance also fattens unconditional tails.

## Where to start

- **2.4.3 Variance Ratios and 2.8 Recent Empirical Evidence.** Use $\psi^*(q)$ to test the random-walk state equation on premiums, the underlying and implied volatility, since intraday variance moves.
- **3.1 Nonsynchronous Trading, 3.2.1 Bid-Ask Bounce and 3.4.2 Estimating the Effective Bid-Ask Spread.** The bounce term $I_t s/2$, with variance $s^2/4$, sets a floor for the Kalman filter's observation variance on traded prices. Stale option and underlying quotes create spurious cross-autocorrelation.
- **9.3.2 Estimating $\sigma$ in the Black-Scholes Model, 9.3.3 Quantifying the Precision of Option Price Estimators and 9.3.5 Implied Volatility Estimators.** $V_f$ is the static version of the EKF's propagation through vega.
- **12.2 Models of Changing Volatility and 12.5 Overfitting and Data-Snooping.** A random-walk volatility state is the IGARCH limit, so a fitted $\alpha+\beta$ below one argues for mean-reverting forecasts. Section 12.5 warns against backtesting many signal variants.
