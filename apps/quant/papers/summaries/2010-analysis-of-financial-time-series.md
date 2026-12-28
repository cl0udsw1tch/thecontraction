---
title: Analysis of Financial Time Series
year: 2010
basis: secondary
---

Tsay's graduate textbook covers the models used for asset returns, from ARMA processes and unit roots through GARCH, stochastic volatility, state-space models and Markov chain Monte Carlo. It is applied rather than proof-driven. Each model comes with its properties, an estimation recipe, diagnostic checks and a worked example on real return data with software code. It belongs in this library because nearly every model the app uses appears in it in one consistent notation: the random-walk Kalman filter, Black–Scholes as a measurement function, stochastic volatility and MCMC.

## Scope

The third edition has twelve chapters. The first seven treat a single series:

- returns and their distributions
- linear time series: ARMA, unit roots, seasonality, long memory and portmanteau tests
- conditional heteroscedastic models: ARCH, GARCH, IGARCH, GARCH-M, EGARCH, threshold GARCH and stochastic volatility
- nonlinear models: threshold, smooth-transition and Markov-switching autoregressions, and neural networks
- high-frequency data: nonsynchronous trading, bid–ask bounce, ordered probit and duration models
- continuous-time models, with Itô's lemma and Black–Scholes
- extreme values, quantiles and value at risk

The next three cover several assets: vector autoregressions and cointegration (with pairs trading), principal components and factor models, and multivariate volatility. The last two cover state-space models with the Kalman filter, and MCMC applied to missing values, outliers, stochastic volatility and Markov switching.

## Key results

1. **A stationary AR(1) series reverts to its mean geometrically, while a random walk's forecast error variance grows linearly with the horizon.**

   $$
   \begin{aligned}
   r_t &= \phi_0 + \phi_1 r_{t-1} + a_t, \qquad \rho_\ell = \phi_1^{\ell}, \qquad \operatorname{Var}(r_t) = \frac{\sigma_a^2}{1-\phi_1^2},\\
   p_t &= p_{t-1} + a_t \quad\Longrightarrow\quad \operatorname{Var}\big[p_{h+\ell} - \hat p_h(\ell)\big] = \ell\,\sigma_a^2 .
   \end{aligned}
   $$

   Here $a_t$ is white noise with variance $\sigma_a^2$, $|\phi_1| < 1$, $\rho_\ell$ is the lag-$\ell$ autocorrelation, and $\hat p_h(\ell)$ is the $\ell$-step forecast made at time $h$, which for a random walk is just $p_h$. The unit-root case $\phi_1 = 1$ is tested with the Dickey–Fuller statistic $(\hat\phi_1 - 1)/\operatorname{se}(\hat\phi_1)$, whose null distribution is non-standard. The Ljung–Box statistic $Q(m) = T(T+2)\sum_{\ell=1}^{m}\hat\rho_\ell^2/(T-\ell)$ tests serial correlation in $T$ observations. For a raw series it is compared with $\chi^2_m$.

2. **GARCH(1,1) builds today's variance from a constant, yesterday's squared shock and yesterday's variance, and its forecasts decay towards the unconditional variance.**

   $$
   \begin{aligned}
   a_t &= \sigma_t\epsilon_t, \qquad \sigma_t^2 = \alpha_0 + \alpha_1 a_{t-1}^2 + \beta_1\sigma_{t-1}^2,\\
   \sigma_h^2(\ell) &= \alpha_0 + (\alpha_1+\beta_1)\,\sigma_h^2(\ell-1) \;\longrightarrow\; \frac{\alpha_0}{1-\alpha_1-\beta_1} \quad (\ell \to \infty).
   \end{aligned}
   $$

   Here $a_t$ is the return shock and $\epsilon_t$ is IID with mean 0 and variance 1. The constraints are $\alpha_0 > 0$, $\alpha_1, \beta_1 \ge 0$ and $\alpha_1 + \beta_1 < 1$, and $\sigma_h^2(\ell)$ is the $\ell$-step variance forecast from origin $h$. Setting $\eta_t = a_t^2 - \sigma_t^2$ makes $a_t^2$ an ARMA(1,1). That is why Ljung–Box tests on squared residuals, and Engle's Lagrange multiplier test, detect ARCH effects. Even with Gaussian $\epsilon_t$ the shocks are fat-tailed, with kurtosis above 3. Setting $\alpha_1 + \beta_1 = 1$ gives IGARCH, whose zero-drift form is the RiskMetrics exponentially weighted variance.

3. **Stochastic volatility puts its own shock into the log variance, and taking logs of squared shocks turns the model into a linear state-space model.**

   $$
   a_t = \sigma_t\epsilon_t, \qquad \ln\sigma_t^2 = \alpha_0 + \alpha_1\ln\sigma_{t-1}^2 + v_t, \qquad \ln a_t^2 = \ln\sigma_t^2 + \ln\epsilon_t^2 .
   $$

   Here $\epsilon_t \sim N(0,1)$ and $v_t \sim N(0,\sigma_v^2)$ are independent and $|\alpha_1| < 1$. The book also allows higher-order and long-memory versions. The extra shock makes SV more flexible than GARCH, but its likelihood has no closed form. The third equation is linear in the state with non-Gaussian noise $\ln\epsilon_t^2$, so a Kalman filter gives quasi-likelihood estimates and MCMC gives exact Bayesian ones.

4. **Under geometric Brownian motion, log returns are normal. This gives simple estimators of drift and volatility, and the Black–Scholes price.**

   $$
   \begin{aligned}
   dP_t &= \mu P_t\,dt + \sigma P_t\,dw_t \quad\Longrightarrow\quad d\ln P_t = \big(\mu - \tfrac{1}{2}\sigma^2\big)\,dt + \sigma\,dw_t,\\
   \hat\sigma &= \frac{s_r}{\sqrt{\Delta}}, \qquad \hat\mu = \frac{\bar r}{\Delta} + \frac{\hat\sigma^2}{2},\\
   c_t &= P_t\,\Phi(d_+) - K e^{-r_f(T-t)}\,\Phi(d_-), \qquad d_\pm = \frac{\ln(P_t/K) + (r_f \pm \sigma^2/2)(T-t)}{\sigma\sqrt{T-t}} .
   \end{aligned}
   $$

   Here $w_t$ is a Wiener process, and $\bar r$ and $s_r$ are the sample mean and standard deviation of log returns observed every $\Delta$ years. $c_t$ is a European call with strike $K$ and expiry $T$, $r_f$ is the risk-free rate, and $\Phi$ is the standard normal distribution function. The first line is Itô's lemma applied to $\ln P_t$. The book develops it informally, derives the Black–Scholes differential equation and extends the model to jump diffusions.

5. **The local trend (random walk plus noise) model is filtered exactly by the Kalman filter, and the filter's innovations give the likelihood.**

   $$
   \begin{aligned}
   y_t &= \mu_t + e_t, \qquad \mu_{t+1} = \mu_t + \eta_t,\\
   v_t &= y_t - \mu_{t|t-1}, \qquad V_t = \Sigma_{t|t-1} + \sigma_e^2, \qquad K_t = \Sigma_{t|t-1}/V_t,\\
   \mu_{t+1|t} &= \mu_{t|t-1} + K_t v_t, \qquad \Sigma_{t+1|t} = \Sigma_{t|t-1}(1 - K_t) + \sigma_\eta^2,\\
   \ln L &= -\frac{1}{2}\sum_{t=1}^{T}\Big(\ln 2\pi + \ln V_t + \frac{v_t^2}{V_t}\Big).
   \end{aligned}
   $$

   Here $y_t$ is the observation and $\mu_t$ the unobserved level, with independent noises $e_t \sim N(0,\sigma_e^2)$ and $\eta_t \sim N(0,\sigma_\eta^2)$. $\mu_{t|t-1}$ and $\Sigma_{t|t-1}$ are the predicted mean and variance of $\mu_t$, $v_t$ is the innovation with variance $V_t$, and $K_t$ is the gain. Maximizing $\ln L$ estimates the two noise variances. A backward pass gives smoothed states, and a missing observation simply skips the update. The book then puts ARMA models, regressions with time-varying CAPM betas and unobserved-component models in the same form.

6. **Gibbs sampling and Metropolis–Hastings draw from a posterior one block at a time, which makes latent-variable models such as SV tractable.**

   $$
   \begin{aligned}
   \theta_k^{(j)} &\sim f\big(\theta_k \mid X,\, \theta_1^{(j)},\dots,\theta_{k-1}^{(j)},\, \theta_{k+1}^{(j-1)},\dots\big),\\
   \alpha &= \min\left\{1,\; \frac{f(\theta^*\mid X)\,q(\theta^{(j-1)}\mid\theta^*)}{f(\theta^{(j-1)}\mid X)\,q(\theta^*\mid\theta^{(j-1)})}\right\}.
   \end{aligned}
   $$

   Here $X$ is the data, $\theta_k$ is a block of parameters or latent states, and $j$ counts iterations. When a conditional cannot be sampled directly, a proposal $\theta^*$ from density $q$ is accepted with probability $\alpha$. With conjugate priors the conditionals are standard. For example, a normal mean with prior $N(\mu_0,\sigma_0^2)$ and $n$ observations of variance $\sigma^2$ has posterior precision $n/\sigma^2 + 1/\sigma_0^2$, the same precision-adding step the Kalman filter makes. The book applies these samplers to regressions with time-series errors, missing values, outliers, univariate and multivariate SV, and Markov switching.

## Where to start

- **State-space models and the Kalman filter.** The local trend model is the app's random-walk filter. The innovation likelihood, smoothing and missing-value handling apply directly to premiums, the underlying and implied volatility.
- **Conditional heteroscedastic models.** GARCH and SV are the two standard ways to let a filter's noise variance move over time. The tests for ARCH effects are a ready check on the filter's innovations.
- **Continuous-time models.** Geometric Brownian motion, Itô's lemma and Black–Scholes are what the EKF linearizes. The volatility estimator shows how the sampling interval $\Delta$ enters.
- **MCMC, its stochastic volatility sections in particular.** This is the textbook route to Kim, Shephard and Chib's samplers.
- **High-frequency data.** Nonsynchronous trading and bid–ask bounce matter at the 30-second and 1-minute sampling the app needs.
