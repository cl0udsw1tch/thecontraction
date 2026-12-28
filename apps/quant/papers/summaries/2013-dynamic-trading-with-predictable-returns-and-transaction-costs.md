---
title: Dynamic Trading with Predictable Returns and Transaction Costs
year: 2013
basis: paper
---

When returns are predictable from several signals that decay at different speeds, and trading has a quadratic cost, what is the optimal dynamic portfolio? Gârleanu and Pedersen solve this in closed form. Each period the investor moves a fixed fraction of the way from the current holdings toward an "aim" portfolio, and the aim is itself a discounted average of today's and all expected future cost-free (Markowitz) portfolios. The practical upshot is that once trading is costly, slowly decaying signals deserve more weight than fast ones.

## Setting

There are $S$ securities and dates $t = 0, 1, 2, \dots$. The vector $x_t$ holds the number of shares of each security, and $\Delta x_t = x_t - x_{t-1}$ is the trade. Excess dollar price changes and the signals evolve as

$$
r_{t+1} = B f_t + u_{t+1}, \qquad \Delta f_{t+1} = -\Phi f_t + \varepsilon_{t+1},
$$

where $f_t$ is a $K \times 1$ vector of return-predicting signals known at $t$, $B$ is an $S \times K$ loading matrix, $u_{t+1}$ is noise with conditional covariance $\Sigma$, $\Phi$ is the $K \times K$ mean-reversion ("alpha decay") matrix and $\varepsilon_{t+1}$ is a signal shock with covariance $\Omega$. A trade costs $\tfrac12 \Delta x_t^\top \Lambda \Delta x_t$, where $\Lambda$ acts as a multi-asset Kyle's lambda. An investor with absolute risk aversion $\gamma$ and discount rate $\rho \in (0,1)$ maximizes

$$
E_0\left[\sum_t (1-\rho)^{t+1}\left(x_t^\top r_{t+1} - \tfrac{\gamma}{2} x_t^\top \Sigma x_t\right) - \tfrac{(1-\rho)^t}{2}\,\Delta x_t^\top \Lambda \Delta x_t\right].
$$

Many formulas simplify under Assumption A, $\Lambda = \lambda\Sigma$ with scalar $\lambda > 0$: trading costs scale with risk, as when a dealer is paid for the variance of the inventory they absorb. The benchmark is the no-cost Markowitz portfolio, $\text{Markowitz}_t = (\gamma\Sigma)^{-1} B f_t$.

## Key results

1. **The optimal trade closes a constant fraction of the gap to an aim portfolio.**

   $$
   x_t = x_{t-1} + \Lambda^{-1}A_{xx}\,(\text{aim}_t - x_{t-1}), \qquad \text{aim}_t = A_{xx}^{-1}A_{xf}\, f_t
   $$

   Here $A_{xx}$ and $A_{xf}$ are value-function coefficients given explicitly. Under Assumption A the trading rate is the scalar $a/\lambda < 1$, so $x_t = (1 - a/\lambda)\,x_{t-1} + (a/\lambda)\,\text{aim}_t$, with

   $$
   a = \frac{-(\gamma(1-\rho) + \lambda\rho) + \sqrt{(\gamma(1-\rho)+\lambda\rho)^2 + 4\gamma\lambda(1-\rho)^2}}{2(1-\rho)}.
   $$

   The rate does not depend on the current position. It falls as $\lambda$ rises and increases with $\gamma$, since a more risk-averse (or smaller) investor finds deviating from the aim more painful.

2. **Aim in front of the target.** With $z = \gamma/(\gamma + a)$, Assumption A gives

   $$
   \text{aim}_t = z\,\text{Markowitz}_t + (1-z)\,E_t[\text{aim}_{t+1}] = \sum_{\tau = t}^{\infty} z(1-z)^{\tau - t}\, E_t[\text{Markowitz}_\tau].
   $$

   Because the investor trades slowly, today's position will still be held after the target has moved, so the aim anticipates where the Markowitz portfolio is heading. Higher costs lower $z$ and shift weight toward the future.

3. **Each signal is shrunk according to its alpha decay.** Under Assumption A,

   $$
   \text{aim}_t = (\gamma\Sigma)^{-1} B \left(I + \tfrac{a}{\gamma}\Phi\right)^{-1} f_t .
   $$

   With diagonal $\Phi = \mathrm{diag}(\phi^1,\dots,\phi^K)$, signal $f^k_t$ is divided by $1 + \phi^k a/\gamma$. The aim is a Markowitz portfolio built from shrunk signals: fast-decaying signals are shrunk most, and the relative weight of a persistent signal rises with $\lambda$. A long-run follower of the rule holds an exponentially weighted average of past aims, $x_t = \sum_{\tau \le t} \tfrac{a}{\lambda}(1 - \tfrac{a}{\lambda})^{t-\tau}\,\text{aim}_\tau$.

4. **A one-period cost-aware optimizer cannot reproduce the dynamic rule.** The static solution is

   $$
   x_t = x_{t-1} + \frac{\gamma}{\gamma + \lambda}\left(\text{Markowitz}_t - x_{t-1}\right).
   $$

   Retuning $\gamma$ and $\lambda$ can match the trading speed, but with several signals it cannot reproduce the decay-based reweighting. On 15 commodity futures (1996 to January 2009), using 5-day, 1-year and 5-year rolling Sharpe ratios of past price changes as signals (half-lives 2.4, 206 and 700 days), the dynamic strategy's annualized net Sharpe ratio was 0.58, against 0.46 for the best static rule and −9.84 for trading straight to Markowitz (0.83 gross). With trading costs doubled, the dynamic and best static figures were 0.53 and 0.39.

## Why it holds

The problem is linear-quadratic, so the value function of the inherited position and the signals is quadratic. The envelope condition from the Bellman equation reads

$$
-A_{xx}\,x_{t-1} + A_{xf}\,f_t = \Lambda\,(x_t - x_{t-1}),
$$

meaning the value of one more inherited share equals the marginal trading cost it saves. Rearranging gives result 1. Under Assumption A, $A_{xx} = a\Sigma$, where $a$ is the positive root of $a^2 + (\gamma + \bar\lambda\rho)\,a - \lambda\gamma = 0$ with $\bar\lambda = \lambda/(1-\rho)$. Iterating the aim recursion forward with $E_t f_\tau = (I - \Phi)^{\tau - t} f_t$ sums a geometric series into result 3.

## In practice

- **Signal blending and execution:** estimate each signal's AR(1) decay, shrink it by $1/(1+\phi^k a/\gamma)$ and trade a constant fraction toward the resulting aim, with no multi-period optimizer to re-solve each bar. The paper likens the constant rate to continuously working passive limit orders near the mid.
- **Kalman filtering:** the policy uses $B$, $\Phi$, $\Sigma$, $\Lambda$, $\gamma$ and $\rho$ but not the shock covariance $\Omega$. A filtered signal estimate that follows the same AR(1) transition can therefore serve as $f_t$, provided $\Sigma$ is the predictive return covariance including the filter's estimation error.
- **Persistent impact:** if a trade also shifts the price by $C\Delta x_t$ and this distortion decays at resiliency $R$, so $D_{t+1} = (I-R)(D_t + C\Delta x_t)$, the rule keeps its partial-adjustment form with a different rate matrix, and the aim also depends on $D_t$. With purely persistent impact the first trade is larger.
- **Caveats:** quadratic costs and constant $\Sigma$ fit liquid futures better than options, where proportional spread costs (which create no-trade bands) and state-dependent greeks dominate. The predictive regressions are in-sample and costs are calibrated from equity price-impact estimates, so the Sharpe comparison illustrates the mechanism, not a tradable backtest.
