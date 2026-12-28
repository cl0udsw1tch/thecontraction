---
title: Bayesian Filtering and Smoothing
year: 2023
basis: paper
---

Särkkä and Svensson derive the main state-space estimators in one Bayesian notation: Kalman, extended, sigma-point and iterated filters, particle filters, the matching smoothers, and parameter estimation. It is concise but derives every algorithm. The second edition adds model building, discretization of continuous-time dynamics, iterated EKFs and smoothers, and posterior linearization. It is here because the app's random-walk Kalman filter and delta–vega EKF are its Chapters 6 and 7, and fitting noise covariances on a prior window is its Chapter 16.

## Scope

- **Chapters 1–5:** Bayesian inference, recursive regression, discretizing continuous-time dynamics, and building state-space models, including non-Gaussian measurements and hidden Markov models.
- **Chapters 6–10:** the Bayesian filtering equations and the Kalman filter; extended and iterated EKFs; Gaussian filters (Gauss–Hermite, cubature, unscented); statistical linear regression and posterior linearization.
- **Chapter 11:** particle filters, from importance sampling and resampling to auxiliary and Rao–Blackwellized filters.
- **Chapters 12–15:** the RTS smoother and its extended, sigma-point, posterior-linearization and particle counterparts, plus the Viterbi algorithm.
- **Chapter 16:** parameter estimation by optimization, MCMC and EM, with filters supplying the likelihoods.
- **Chapter 17:** choosing a method. Appendices cover Gaussian identities and the Kalman filter's parameter derivatives.

## Key results

1. **Bayesian filtering is a two-step recursion: propagate through the dynamics, then condition with Bayes' rule.**

   $$
   p(\mathbf{x}_k\mid\mathbf{y}_{1:k-1}) = \int p(\mathbf{x}_k\mid\mathbf{x}_{k-1})\,p(\mathbf{x}_{k-1}\mid\mathbf{y}_{1:k-1})\,d\mathbf{x}_{k-1}, \qquad p(\mathbf{x}_k\mid\mathbf{y}_{1:k}) = \frac{p(\mathbf{y}_k\mid\mathbf{x}_k)\,p(\mathbf{x}_k\mid\mathbf{y}_{1:k-1})}{Z_k}.
   $$

   The state $\mathbf{x}_k$ is Markov, and each measurement $\mathbf{y}_k$ depends only on the current state. The normalizer $Z_k = p(\mathbf{y}_k\mid\mathbf{y}_{1:k-1})$ is the predictive density of the new observation. Every later algorithm computes these two integrals exactly or approximately.

2. **For linear Gaussian models the recursion is exact, and it is the Kalman filter.**

   $$
   \begin{aligned}
   \mathbf{m}_k^- &= \mathbf{A}_{k-1}\mathbf{m}_{k-1}, &\quad \mathbf{P}_k^- &= \mathbf{A}_{k-1}\mathbf{P}_{k-1}\mathbf{A}_{k-1}^\top + \mathbf{Q}_{k-1},\\
   \mathbf{v}_k &= \mathbf{y}_k - \mathbf{H}_k\mathbf{m}_k^-, &\quad \mathbf{S}_k &= \mathbf{H}_k\mathbf{P}_k^-\mathbf{H}_k^\top + \mathbf{R}_k,\\
   \mathbf{K}_k &= \mathbf{P}_k^-\mathbf{H}_k^\top\mathbf{S}_k^{-1}, &\quad \mathbf{m}_k &= \mathbf{m}_k^- + \mathbf{K}_k\mathbf{v}_k, \qquad \mathbf{P}_k = \mathbf{P}_k^- - \mathbf{K}_k\mathbf{S}_k\mathbf{K}_k^\top .
   \end{aligned}
   $$

   Here $\mathbf{x}_k = \mathbf{A}_{k-1}\mathbf{x}_{k-1} + \mathbf{q}_{k-1}$ and $\mathbf{y}_k = \mathbf{H}_k\mathbf{x}_k + \mathbf{r}_k$, with noise covariances $\mathbf{Q}_{k-1}$ and $\mathbf{R}_k$. The filtering distribution is $\mathrm{N}(\mathbf{m}_k,\mathbf{P}_k)$, and $\mathbf{v}_k$ is the innovation, with covariance $\mathbf{S}_k$. A Wiener process sampled at gaps $\Delta t_{k-1}$ is exactly a random walk with $\mathbf{A} = \mathbf{I}$ and $\mathbf{Q}_{k-1} = \mathbf{Q}^c\,\Delta t_{k-1}$, where $\mathbf{Q}^c$ is the noise spectral density.

3. **The EKF linearizes the dynamic and measurement functions at the current mean, then runs the Kalman equations.**

   $$
   \mathbf{m}_k^- = \mathbf{f}(\mathbf{m}_{k-1}), \quad \mathbf{P}_k^- = \mathbf{F}_x\mathbf{P}_{k-1}\mathbf{F}_x^\top + \mathbf{Q}_{k-1}, \quad \mathbf{v}_k = \mathbf{y}_k - \mathbf{h}(\mathbf{m}_k^-), \quad \mathbf{S}_k = \mathbf{H}_x\mathbf{P}_k^-\mathbf{H}_x^\top + \mathbf{R}_k .
   $$

   Here $\mathbf{x}_k = \mathbf{f}(\mathbf{x}_{k-1}) + \mathbf{q}_{k-1}$ and $\mathbf{y}_k = \mathbf{h}(\mathbf{x}_k) + \mathbf{r}_k$, and $\mathbf{F}_x$, $\mathbf{H}_x$ are the Jacobians of $\mathbf{f}$ at $\mathbf{m}_{k-1}$ and of $\mathbf{h}$ at $\mathbf{m}_k^-$. The gain and update are as in the Kalman filter. If $\mathbf{h}$ is the Black–Scholes price of underlying and volatility, $\mathbf{H}_x$ is the row (delta, vega). It needs differentiable models and Gaussian noise, and degrades when $\mathbf{h}$ curves strongly across the prior's spread. The iterated EKF re-linearizes at the updated mean, which is Gauss–Newton on the MAP objective.

4. **Gaussian filters match moments by numerical integration, and the unscented Kalman filter does it with $2n+1$ sigma points.**

   $$
   \begin{aligned}
   \mathcal{X}^{(0)} &= \mathbf{m}, \qquad \mathcal{X}^{(i)} = \mathbf{m} + \sqrt{n+\lambda}\,\big[\sqrt{\mathbf{P}}\big]_i, \qquad \mathcal{X}^{(i+n)} = \mathbf{m} - \sqrt{n+\lambda}\,\big[\sqrt{\mathbf{P}}\big]_i, \qquad i = 1,\dots,n,\\
   W_0^{(m)} &= \frac{\lambda}{n+\lambda}, \qquad W_0^{(c)} = \frac{\lambda}{n+\lambda} + (1-\alpha^2+\beta), \qquad W_i^{(m)} = W_i^{(c)} = \frac{1}{2(n+\lambda)}, \qquad \lambda = \alpha^2(n+\kappa) - n .
   \end{aligned}
   $$

   The general Gaussian filter replaces linearization with the moments of $\mathbf{f}(\mathbf{x})$ and $\mathbf{h}(\mathbf{x})$ under $\mathrm{N}(\mathbf{m},\mathbf{P})$, using the gain $\mathbf{K}_k = \mathbf{C}_k\mathbf{S}_k^{-1}$ with state–measurement cross-covariance $\mathbf{C}_k$. Gauss–Hermite, cubature and unscented rules approximate these Gaussian integrals. The UKF passes the sigma points through the model and forms weighted moments. Here $n$ is the state dimension, $[\sqrt{\mathbf{P}}]_i$ is the $i$-th column of a square root of $\mathbf{P}$, and $\alpha$, $\beta$, $\kappa$ are tuning parameters. No Jacobians are needed. The mean is exact for cubic polynomials, the covariance only for linear functions.

5. **The particle filter represents the posterior by weighted samples and resamples when the weights degenerate.**

   $$
   w_k^{(i)} \propto w_{k-1}^{(i)}\,\frac{p(\mathbf{y}_k\mid\mathbf{x}_k^{(i)})\,p(\mathbf{x}_k^{(i)}\mid\mathbf{x}_{k-1}^{(i)})}{\pi(\mathbf{x}_k^{(i)}\mid\mathbf{x}_{k-1}^{(i)},\mathbf{y}_{1:k})}, \qquad n_{\mathrm{eff}} \approx \frac{1}{\sum_{i=1}^{N}\big(w_k^{(i)}\big)^2}.
   $$

   The $N$ particles are drawn from an importance distribution $\pi$, and the weights correct for its mismatch with the posterior. When $n_{\mathrm{eff}}$ falls well below $N$ (for example under $N/10$), resampling duplicates heavy particles and drops light ones. The bootstrap filter proposes from the dynamics, so each weight is just the likelihood. Particle filters need no Gaussian or smoothness assumption and handle outliers that break Gaussian filters, at much higher cost. Small process noise causes sample impoverishment, which makes static parameters awkward.

6. **The RTS smoother runs backward over stored Kalman-filter output to condition every state on all the data.**

   $$
   \begin{aligned}
   \mathbf{G}_k &= \mathbf{P}_k\mathbf{A}_k^\top\big[\mathbf{P}_{k+1}^-\big]^{-1},\\
   \mathbf{m}_k^s &= \mathbf{m}_k + \mathbf{G}_k\big[\mathbf{m}_{k+1}^s - \mathbf{m}_{k+1}^-\big],\\
   \mathbf{P}_k^s &= \mathbf{P}_k + \mathbf{G}_k\big[\mathbf{P}_{k+1}^s - \mathbf{P}_{k+1}^-\big]\mathbf{G}_k^\top .
   \end{aligned}
   $$

   Starting from $\mathbf{m}_T^s = \mathbf{m}_T$ and $\mathbf{P}_T^s = \mathbf{P}_T$, it combines the filter's predictions $\mathbf{m}_{k+1}^-$, $\mathbf{P}_{k+1}^-$ into the moments of $p(\mathbf{x}_k\mid\mathbf{y}_{1:T})$. The gain $\mathbf{G}_k$ sets how much a surprise at step $k+1$ revises step $k$. The extended RTS smoother replaces $\mathbf{A}_k$ with the Jacobian of $\mathbf{f}$. Smoothed estimates use future data, so they suit backtest analysis and EM, not live signals.

7. **Running the filter at fixed parameters yields the marginal likelihood, so noise covariances can be fitted by optimization, EM or MCMC.**

   $$
   \varphi_k(\boldsymbol{\theta}) = \varphi_{k-1}(\boldsymbol{\theta}) + \tfrac12\log\big|2\pi\,\mathbf{S}_k(\boldsymbol{\theta})\big| + \tfrac12\,\mathbf{v}_k^\top(\boldsymbol{\theta})\,\mathbf{S}_k^{-1}(\boldsymbol{\theta})\,\mathbf{v}_k(\boldsymbol{\theta}), \qquad \varphi_0(\boldsymbol{\theta}) = -\log p(\boldsymbol{\theta}).
   $$

   The energy function $\varphi_T(\boldsymbol{\theta})$ is the negative log of likelihood times prior, so $p(\boldsymbol{\theta}\mid\mathbf{y}_{1:T}) \propto \exp(-\varphi_T(\boldsymbol{\theta}))$. It follows from the prediction error decomposition $p(\mathbf{y}_{1:T}\mid\boldsymbol{\theta}) = \prod_k p(\mathbf{y}_k\mid\mathbf{y}_{1:k-1},\boldsymbol{\theta})$, whose factors are the Kalman filter's innovation densities. It is exact for linear models. With an EKF or UKF it is approximate, and the parameter posterior comes out biased and typically too narrow. Particle filters give a stochastic estimate for particle MCMC, and EM pairs the RTS smoother with closed-form updates.

## Where to start

- **Sections 4.2 and 6.3 (Examples 4.4 and 6.7).** Exact discretization of the Wiener process and the scalar random-walk Kalman filter: the app's baseline model.
- **Sections 7.2, 7.4, 8.7–8.8 and 17.1.** The EKF, iterated EKF and UKF, with the epilogue's advice: start with the EKF, iterate if linearization error matters, and move to sigma points if it fails. In the app, the EKF is most at risk on deep out-of-the-money or near-expiry options, where delta and vega shift quickly. A UKF needs only Black–Scholes prices, no Greeks.
- **Sections 16.1, 16.3.2–16.3.3 and Appendix A.10.** The energy function and its derivatives fit the noise covariances on a prior window, for both the per-tick refit and the running variant. Estimation should use the same filter approximation as live use.
- **Sections 12.2 and 13.1.** RTS and extended RTS smoothers reconstruct underlying and volatility paths offline in backtests, and supply the E-step of EM.
- **Sections 11.4–11.7 and 16.3.5.** Particle filters and likelihoods for non-Gaussian cases such as fat-tailed jumps, outlier quotes or regime switches, with Rao–Blackwellization when part of the state stays linear Gaussian.
