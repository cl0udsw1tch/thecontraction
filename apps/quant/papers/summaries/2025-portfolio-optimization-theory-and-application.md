---
title: Portfolio Optimization: Theory and Application
year: 2025
basis: paper
---

Palomar treats portfolio design as a two-stage pipeline: model the returns, then solve a convex (or tractably nonconvex) program with an algorithm built for it. Written for graduate students and quants with a signal-processing background, it uses heavy-tailed rather than Gaussian models, comes with R and Python code, and is free as a PDF from the author. It is in the library as the broadest single reference for the step after a Bayesian or Kalman forecast: turning a mean, a covariance and their uncertainty into weights, and then testing the result honestly.

## Scope

Part I (Chapters 2–5) models financial data: stylized facts; i.i.d. estimation with robust and heavy-tailed estimators, shrinkage, factor models and Black–Litterman; time-series mean and volatility models, unified as state-space models solved by the Kalman filter; and graphs of assets learned from data. Part II (Chapters 6–16) takes each portfolio formulation from problem statement to algorithm: basics (NAV accounting, transaction costs, constraints, performance measures, heuristic and risk-based portfolios); mean–variance, maximum Sharpe ratio, Kelly and utility portfolios; backtesting; higher moments; downside, CVaR and drawdown risk; risk parity; hierarchical-clustering portfolios such as HRP; sparse index tracking; robust and resampled portfolios; pairs trading and statistical arbitrage; and deep learning. Appendices A and B cover convex optimization and the solvers used throughout, including fractional programming, majorization–minimization and ADMM. The preface excludes options, multi-period optimization and order-book trading, so everything is single-period.

## Key results

1. **Mean–variance weights are a covariance-whitened forecast, and with unit risk aversion they approximate the Kelly portfolio.**

   $$
   \max_{\mathbf{w}}\ \mathbf{w}^\top\boldsymbol{\mu} - \tfrac{\lambda}{2}\mathbf{w}^\top\boldsymbol{\Sigma}\mathbf{w}\ \ \text{s.t.}\ \mathbf{1}^\top\mathbf{w}=1
   \ \Rightarrow\
   \mathbf{w} = \tfrac{1}{\lambda}\boldsymbol{\Sigma}^{-1}(\boldsymbol{\mu}+\nu\mathbf{1}),\quad
   \nu = \frac{\lambda-\mathbf{1}^\top\boldsymbol{\Sigma}^{-1}\boldsymbol{\mu}}{\mathbf{1}^\top\boldsymbol{\Sigma}^{-1}\mathbf{1}}
   $$

   Here $\boldsymbol{\mu}$ and $\boldsymbol{\Sigma}$ are the mean and covariance of next-period returns and $\lambda$ is risk aversion. Varying $\lambda$ traces the efficient frontier from the maximum-return portfolio to the minimum-variance portfolio. Expanding the log growth rate gives $E[\log(1+\mathbf{w}^\top\mathbf{r})] \approx \mathbf{w}^\top\boldsymbol{\mu} - \tfrac12\mathbf{w}^\top\boldsymbol{\Sigma}\mathbf{w}$, which is the case $\lambda=1$, so for a single asset the growth-optimal fraction is $\mu/\sigma^2$, clipped to $[0,1]$. The maximum Sharpe ratio portfolio is a nonconvex ratio, but the Schaible change of variables turns it into a quadratic program: minimize $\mathbf{y}^\top\boldsymbol{\Sigma}\mathbf{y}$ subject to $\mathbf{y}^\top(\boldsymbol{\mu}-r_f\mathbf{1})=1$ and $\mathbf{y}\ge 0$, then set $\mathbf{w}=\mathbf{y}/\mathbf{1}^\top\mathbf{y}$.

2. **Black–Litterman is a Gaussian posterior update, and shrinkage is its one-parameter relative.**

   $$
   \begin{aligned}
   \boldsymbol{\mu}_{\mathrm{BL}} &= \boldsymbol{\pi} + \tau\boldsymbol{\Sigma}\mathbf{P}^\top\left(\tau\mathbf{P}\boldsymbol{\Sigma}\mathbf{P}^\top+\boldsymbol{\Omega}\right)^{-1}(\mathbf{v}-\mathbf{P}\boldsymbol{\pi}),\\
   \boldsymbol{\Sigma}_{\mathrm{BL}} &= (1+\tau)\boldsymbol{\Sigma} - \tau^2\boldsymbol{\Sigma}\mathbf{P}^\top\left(\tau\mathbf{P}\boldsymbol{\Sigma}\mathbf{P}^\top+\boldsymbol{\Omega}\right)^{-1}\mathbf{P}\boldsymbol{\Sigma}
   \end{aligned}
   $$

   The prior is $\boldsymbol{\mu}\sim\mathcal{N}(\boldsymbol{\pi},\tau\boldsymbol{\Sigma})$ around an equilibrium or historical mean $\boldsymbol{\pi}$ (with $\tau\approx 1/T$ for $T$ observations), and $K$ views state $\mathbf{P}\boldsymbol{\mu}\sim\mathcal{N}(\mathbf{v},\boldsymbol{\Omega})$. The update has the form of a Kalman measurement step, and $\boldsymbol{\Sigma}_{\mathrm{BL}}$ adds the remaining parameter uncertainty to return risk. Plain shrinkage, $\hat{\boldsymbol{\theta}}_{\mathrm{sh}} = (1-\rho)\hat{\boldsymbol{\theta}}+\rho\,\boldsymbol{\theta}_{\mathrm{tgt}}$, trades bias for variance. In the book's experiments, shrinking the sample mean helps far more than shrinking the covariance, and shrinking toward zero works best.

3. **Worst-case robustness turns forecast uncertainty into an explicit penalty.**

   $$
   \min_{\boldsymbol{\mu}\in\mathcal{U}} \mathbf{w}^\top\boldsymbol{\mu} = \mathbf{w}^\top\hat{\boldsymbol{\mu}} - \kappa\,\lVert \mathbf{S}^{1/2}\mathbf{w}\rVert_2,
   \qquad \mathcal{U} = \{\hat{\boldsymbol{\mu}} + \kappa\mathbf{S}^{1/2}\mathbf{u} : \lVert\mathbf{u}\rVert_2\le 1\}
   $$

   If the true mean lies in an ellipsoid of shape $\mathbf{S}$ around the estimate $\hat{\boldsymbol{\mu}}$, typically $\mathbf{S}=\boldsymbol{\Sigma}/T$, the covariance of the estimate, then the worst-case return is the forecast minus $\kappa$ standard errors of the portfolio's forecast. The robust portfolio is then a convex second-order cone program. A box set with half-widths $\boldsymbol{\delta}$ gives the penalty $\lvert\mathbf{w}\rvert^\top\boldsymbol{\delta}$, and an $\ell_1$ ball of suitable radius makes the quintile and $1/N$ portfolios exact robust solutions, which the book uses to explain why those heuristics work. Bagging, which averages optimal weights over bootstrap resamples, is the nonparametric alternative, and like the robust designs it gives up the best outcomes to avoid the worst.

4. **Risk parity solves a convex problem whose stationarity condition is the risk-budget equation.**

   $$
   \mathrm{RC}_i = \frac{w_i(\boldsymbol{\Sigma}\mathbf{w})_i}{\sqrt{\mathbf{w}^\top\boldsymbol{\Sigma}\mathbf{w}}},\qquad
   \min_{\mathbf{x}\ge 0}\ \tfrac12\mathbf{x}^\top\boldsymbol{\Sigma}\mathbf{x} - \mathbf{b}^\top\log\mathbf{x}
   \ \Rightarrow\ \boldsymbol{\Sigma}\mathbf{x} = \mathbf{b}/\mathbf{x},\quad \mathbf{w} = \mathbf{x}/\mathbf{1}^\top\mathbf{x}
   $$

   By Euler's theorem the risk contributions $\mathrm{RC}_i$ sum to portfolio volatility. A risk budget $\mathbf{b}$ that sums to one asks for $w_i(\boldsymbol\Sigma\mathbf{w})_i = b_i\,\mathbf{w}^\top\boldsymbol\Sigma\mathbf{w}$, and the convex problem above solves it, with $\mathbf{b}/\mathbf{x}$ taken elementwise. With a diagonal covariance the solution is $w_i\propto\sqrt{b_i}/\sigma_i$, the inverse-volatility portfolio. The book derives Newton, coordinate-descent and majorization–minimization solvers, and presents hierarchical risk parity as a recursive inverse-variance split down a clustering tree.

5. **Backtest returns must be lagged and charged for turnover.**

   $$
   R_t = (\mathbf{w}^{\mathrm{reb}}_{t-1})^\top\mathbf{r}_t - \sum_{i}\tau_i\,\lvert w^{\mathrm{reb}}_{i,t-1}-w_{i,t-1}\rvert,
   \qquad \tau_i^{\mathrm{slip}} \approx \frac{\mathrm{ask}_i-\mathrm{bid}_i}{\mathrm{ask}_i+\mathrm{bid}_i}
   $$

   Here $\mathbf{w}_{t-1}$ and $\mathbf{w}^{\mathrm{reb}}_{t-1}$ are the weights before and after rebalancing, and $\mathbf{r}_t$ is the return realized over period $t$. Weights decided with information up to $t-1$ earn $\mathbf{r}_t$, and pairing $\mathbf{w}_t$ with $\mathbf{r}_t$ is the look-ahead error the book demonstrates on a moving-average rule. Costs are taken as proportional to turnover: a fee rate plus an asset-specific slippage rate equal to the half-spread over the mid-price. The backtesting chapter lists "seven sins" (survivorship, look-ahead, storytelling, data snooping, costs, outliers and shorting costs) and, instead of one historical path, recommends many walk-forward backtests on random subsets of assets and time windows, plus synthetic stress tests.

6. **A random-walk state-space model tracks a drifting hedge ratio.**

   $$
   y_{1t} = \mu_t + \gamma_t\,y_{2t} + \epsilon_t,\qquad
   \begin{bmatrix}\mu_{t+1}\\ \gamma_{t+1}\end{bmatrix} = \begin{bmatrix}\mu_t\\ \gamma_t\end{bmatrix} + \boldsymbol{\eta}_t,\qquad
   z_t = \frac{y_{1t}-\gamma_{t|t-1}y_{2t}-\mu_{t|t-1}}{1+\gamma_{t|t-1}}
   $$

   Here $y_{1t}$ and $y_{2t}$ are the log-prices of a cointegrated pair, the noises $\epsilon_t$ and $\boldsymbol{\eta}_t$ are Gaussian, and the Kalman filter's one-step predictions $\mu_{t|t-1}$ and $\gamma_{t|t-1}$ give a spread $z_t$, normalized to unit leverage, without look-ahead. The noise variances come from an initial least-squares fit, with one hyperparameter setting the state noise relative to the residual. Positions follow a rolling z-score of the spread, either linearly, $s_t = -\mathrm{clip}(z^{\mathrm{score}}_t/s_0,-1,1)$, or all-in beyond a threshold $s_0$. For a Gaussian z-score the profit-maximizing threshold maximizes $s_0\,(1-\Phi(s_0))$, where $\Phi$ is the standard normal CDF.

## Where to start

- **Section 3.6 and Chapter 14:** the bridge from a forecast and its uncertainty to weights. A Kalman posterior supplies $\hat{\boldsymbol\mu}$ and the covariance of that estimate, which is exactly the ellipsoid shape $\mathbf{S}$ in the robust penalty, and Black–Litterman shows how to fuse model forecasts with a prior.
- **Sections 4.2 and 15.6:** state-space modelling and Kalman filtering of time-varying parameters, written for trading, with practical heuristics for the noise variances.
- **Section 6.1 and Chapter 8:** NAV and cost accounting, timing conventions and honest backtesting. The half-spread slippage model suits wide option spreads, though a linear cost model understates impact for large trades.
- **Chapters 7 and 11:** sizing (mean–variance, Kelly, Sharpe) and risk budgeting across signals or strategies. Since the book never models options, the app has to treat each options strategy's P&L as an asset.
