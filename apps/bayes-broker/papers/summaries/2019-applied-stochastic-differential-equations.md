---
title: Applied Stochastic Differential Equations
year: 2019
basis: paper
---

Särkkä and Solin's graduate textbook treats stochastic differential equations (SDEs) as working tools rather than objects of measure theory. It builds Itô calculus from left-point Riemann sums, derives the statistics of SDE solutions, and then shows how to simulate, discretize, filter and estimate them, with worked examples throughout. It assumes only ODEs, linear algebra and basic Bayesian statistics. It belongs in this library as the continuous-time foundation under the app's filters: the Itô formula behind geometric Brownian motion and Black–Scholes, and the exact discretization that turns a continuous-time random walk into the discrete transition a Kalman filter uses.

## Scope

Chapters 2–4 review ODEs (matrix exponentials, transition matrices, Runge–Kutta), motivate SDEs as white-noise-driven ODEs, and then define them properly through the Itô integral. Chapters 5 and 6 cover generators, the Fokker–Planck–Kolmogorov (FPK) equation, transition densities and moment equations, with a full treatment of linear SDEs. Chapter 7 collects advanced tools: the Lamperti transform, the Girsanov theorem, Doob's h-transform and the Feynman–Kac formula. Chapters 8 and 9 cover numerical simulation (Itô–Taylor and stochastic Runge–Kutta schemes) and Gaussian, linearized and series approximations of nonlinear SDEs. The applied end covers continuous-time and continuous-discrete filtering and smoothing (Chapter 10), parameter estimation (Chapter 11) and Gaussian processes as SDEs (Chapter 12).

Finance appears only in examples. Geometric Brownian motion is presented as the Black–Scholes model, and the Cox–Ingersoll–Ross model is an exercise. Option pricing and stochastic-volatility models are not developed, though the tools they need are.

## Key results

1. **The Itô formula is the stochastic chain rule, and it keeps a second-order term because Brownian increments scale like $\sqrt{dt}$.**

   $$
   d\phi = \frac{\partial\phi}{\partial t}\,dt + (\nabla\phi)^\top d\mathbf{x} + \frac12\operatorname{tr}\big\{(\nabla\nabla^\top\phi)\,d\mathbf{x}\,d\mathbf{x}^\top\big\}, \qquad d\boldsymbol{\beta}\,dt = \mathbf{0},\quad d\boldsymbol{\beta}\,d\boldsymbol{\beta}^\top = \mathbf{Q}\,dt .
   $$

   Here $\mathbf{x}$ solves $d\mathbf{x} = \mathbf{f}(\mathbf{x},t)\,dt + \mathbf{L}(\mathbf{x},t)\,d\boldsymbol{\beta}$, with drift $\mathbf{f}$, dispersion matrix $\mathbf{L}$, and Brownian motion $\boldsymbol{\beta}$ with diffusion matrix $\mathbf{Q}$. The Itô integral evaluates the integrand at the left end of each interval, so it never looks ahead. As a result, $d(\beta^2/2) = \beta\,d\beta + \tfrac12 dt$ rather than the ordinary-calculus answer. Applied to geometric Brownian motion $dx = \mu x\,dt + \sigma x\,d\beta$ with standard $\beta$, it gives the Black–Scholes solution

   $$
   x(t) = x_0\exp\!\Big(\big(\mu - \tfrac12\sigma^2\big)t + \sigma\beta(t)\Big),
   $$

   whose logarithm drifts at $\mu - \sigma^2/2$, not $\mu$.

2. **A linear SDE has a Gaussian solution and an exact discrete-time equivalent at any sampling times.**

   $$
   \begin{aligned}
   \mathbf{x}(t_{k+1}) &= \mathbf{A}_k\,\mathbf{x}(t_k) + \mathbf{q}_k, \qquad \mathbf{q}_k \sim \mathrm{N}(\mathbf{0},\boldsymbol{\Sigma}_k),\\
   \mathbf{A}_k &= \exp(\mathbf{F}\,\Delta t_k), \qquad \boldsymbol{\Sigma}_k = \int_0^{\Delta t_k} \exp\big(\mathbf{F}(\Delta t_k-\tau)\big)\,\mathbf{L}\mathbf{Q}\mathbf{L}^\top \exp\big(\mathbf{F}(\Delta t_k-\tau)\big)^\top d\tau .
   \end{aligned}
   $$

   This holds for the time-invariant SDE $d\mathbf{x} = \mathbf{F}\mathbf{x}\,dt + \mathbf{L}\,d\boldsymbol{\beta}$ with step $\Delta t_k = t_{k+1} - t_k$. The discrete model matches the SDE in distribution at the sample times, which the book calls the equivalent discretization. Equivalently, the mean and covariance obey $d\mathbf{m}/dt = \mathbf{F}\mathbf{m}$ and $d\mathbf{P}/dt = \mathbf{F}\mathbf{P} + \mathbf{P}\mathbf{F}^\top + \mathbf{L}\mathbf{Q}\mathbf{L}^\top$. With $\mathbf{F} = \mathbf{0}$ and $\mathbf{L} = \mathbf{I}$ it reduces to a random walk with $\boldsymbol{\Sigma}_k = \mathbf{Q}\,\Delta t_k$, so the noise grows with elapsed time. For the Ornstein–Uhlenbeck process $dx = -\lambda x\,dt + d\beta$ (diffusion constant $q$) it gives $a_k = e^{-\lambda\Delta t_k}$ and $\Sigma_k = \tfrac{q}{2\lambda}(1 - e^{-2\lambda\Delta t_k})$. When $\boldsymbol{\Sigma}_k$ has no closed form, matrix fraction decomposition computes it.

3. **The density of an SDE solution obeys the FPK equation, and its moments obey ODEs that close only in the linear case.**

   $$
   \begin{aligned}
   \frac{\partial p}{\partial t} &= -\sum_i \frac{\partial}{\partial x_i}\big[f_i\,p\big] + \frac12\sum_{i,j}\frac{\partial^2}{\partial x_i\,\partial x_j}\Big\{\big[\mathbf{L}\mathbf{Q}\mathbf{L}^\top\big]_{ij}\,p\Big\},\\
   \frac{d\mathbf{m}}{dt} &= \mathrm{E}[\mathbf{f}], \qquad \frac{d\mathbf{P}}{dt} = \mathrm{E}\big[\mathbf{f}\,(\mathbf{x}-\mathbf{m})^\top\big] + \mathrm{E}\big[(\mathbf{x}-\mathbf{m})\,\mathbf{f}^\top\big] + \mathrm{E}\big[\mathbf{L}\mathbf{Q}\mathbf{L}^\top\big].
   \end{aligned}
   $$

   Here $p(\mathbf{x},t)$ is the state density, and the expectations are taken under it. Both results come from applying the Itô formula to a test function and taking expectations. Because the moment equations need the unknown density, they are not closed when the drift is nonlinear. Replacing $p$ by $\mathrm{N}(\mathbf{m},\mathbf{P})$ gives the Gaussian assumed density approximation, the basis of continuous-discrete extended and sigma-point Kalman filters.

4. **The Feynman–Kac formula turns a backward parabolic PDE into an expectation over SDE paths.**

   $$
   \begin{aligned}
   &\frac{\partial u}{\partial t} + \sum_i f_i\,\frac{\partial u}{\partial x_i} + \frac12\sum_{i,j}\big[\mathbf{L}\mathbf{Q}\mathbf{L}^\top\big]_{ij}\frac{\partial^2 u}{\partial x_i\,\partial x_j} - r\,u = 0, \qquad u(\mathbf{x},T) = \Psi(\mathbf{x}),\\
   &\Longrightarrow\quad u(\mathbf{x}',t') = e^{-r(T-t')}\,\mathrm{E}\big[\Psi(\mathbf{x}(T))\big].
   \end{aligned}
   $$

   The expectation is over paths of the SDE started at $\mathbf{x}(t') = \mathbf{x}'$, and $r$ is a constant. The proof applies the Itô formula to $e^{-rt}u$ and uses the fact that Itô integrals have mean zero. The book uses the formula to solve PDEs by Monte Carlo. With scalar drift $rx$, dispersion $\sigma x$ and an option payoff $\Psi$, the PDE is the Black–Scholes equation, and the formula is discounted risk-neutral pricing.

5. **Euler–Maruyama is the default simulator, with strong order 1/2 and weak order 1.**

   $$
   \hat{\mathbf{x}}(t_{k+1}) = \hat{\mathbf{x}}(t_k) + \mathbf{f}(\hat{\mathbf{x}}(t_k),t_k)\,\Delta t + \mathbf{L}(\hat{\mathbf{x}}(t_k),t_k)\,\Delta\boldsymbol{\beta}_k, \qquad \Delta\boldsymbol{\beta}_k \sim \mathrm{N}(\mathbf{0},\mathbf{Q}\,\Delta t).
   $$

   Strong order $\gamma$ bounds the path error, $\mathrm{E}|\mathbf{x}(t_M) - \hat{\mathbf{x}}(t_M)| \le K\Delta t^{\gamma}$. Weak order $\alpha$ bounds the error in expectations of polynomials of the state. With additive noise the scheme already has strong order 1. With state-dependent noise, as in GBM, the Milstein correction is needed to reach it. Read as a transition density, the scheme is the Gaussian $\mathrm{N}(\mathbf{x} + \mathbf{f}\,\Delta t,\ \mathbf{L}\mathbf{Q}\mathbf{L}^\top\Delta t)$, which plugs straight into discrete-time filters and approximate likelihoods. The epilogue recommends it as the first scheme to try for sample paths.

6. **For noisy, discretely observed SDEs, the filter's normalizing constants give the marginal likelihood of the parameters.**

   $$
   p(\mathbf{y}_{1:T}\mid\boldsymbol{\theta}) = \prod_{k=1}^{T} Z_k(\boldsymbol{\theta}), \qquad Z_k(\boldsymbol{\theta}) = \int p(\mathbf{y}_k\mid\mathbf{x}(t_k),\boldsymbol{\theta})\,p(\mathbf{x}(t_k)\mid\mathbf{y}_{1:k-1},\boldsymbol{\theta})\,d\mathbf{x}(t_k).
   $$

   Here $\boldsymbol{\theta}$ collects the model parameters, and each $Z_k$ is the predictive density of the next measurement. In the linear Gaussian case it is $\mathrm{N}(\mathbf{y}_k \mid \mathbf{H}_k\mathbf{m}_k^-, \mathbf{S}_k)$ from a Kalman filter run on the equivalent discretization, so the likelihood is exact. For nonlinear models, the same extended, sigma-point or particle approximations used for filtering give approximate likelihoods to optimize or to sample with MCMC. When the state is observed directly, the Ornstein–Uhlenbeck parameters even have closed-form maximum-likelihood estimates.

## Where to start

- **Sections 4.1–4.3, Example 3.8 and Section 7.7.** The Itô formula, the exact GBM solution and Feynman–Kac are the SDE foundations of Black–Scholes. Section 7.3 (Girsanov) adds the change of measure that removes or replaces a drift. The book stops short of stochastic volatility, but a Heston-type model is a two-dimensional SDE that these tools handle directly.
- **Sections 6.1–6.3.** The equivalent discretization sets how the random-walk state noise should scale with irregular tick spacing, as $\mathbf{Q}\,\Delta t_k$. It also gives the Ornstein–Uhlenbeck alternative if implied volatility should mean-revert rather than wander.
- **Sections 9.1–9.3 and 10.5–10.7.** Gaussian assumed-density and linearized discretizations, followed by the continuous-discrete Kalman filter and EKF, connect a continuous-time model to the discrete EKF the app runs.
- **Sections 8.1–8.3.** Euler–Maruyama and Milstein, and the strong/weak distinction, for simulating GBM or stochastic-volatility paths in backtests.
- **Sections 11.3–11.5.** Likelihoods for linear SDEs, approximate likelihoods, and the filter-based marginal likelihood behind fitting noise covariances on a prior window.
