---
title: The Fundamental Law of Active Management
year: 1989
basis: secondary
---

Grinold asks what limits the risk-adjusted value an active manager can add relative to a benchmark. His answer, the fundamental law of active management, is that the information ratio is approximately the information coefficient times the square root of breadth: the skill of each forecast multiplied by the square root of how many independent forecasts are made per year. Modest skill applied to many independent bets can therefore rival high skill applied to a few.

## Setting

All returns are measured relative to a benchmark. For asset $n = 1, \dots, N$, let $\theta_n$ be its residual (active) return, $\omega_n$ the volatility of $\theta_n$, and $\alpha_n$ the manager's forecast of $\theta_n$. A portfolio with active weights $h_n$ has expected residual return $\alpha_P = \sum_n h_n \alpha_n$ and residual risk $\omega_P$. Forecasts often start as standardized scores $z_n$ with mean zero and unit variance. The three quantities in the law are:

- the **information ratio** $\mathrm{IR} = \alpha_P/\omega_P$, annualized, for the best portfolio the forecasts allow;
- the **information coefficient** $\mathrm{IC}$, the correlation between forecasts and the residual returns that follow, which measures skill per forecast;
- **breadth** $\mathrm{BR}$, the number of independent forecasts made per year, so a manager forecasting 100 stocks independently each quarter has $\mathrm{BR} = 400$.

## Key results

1. **The information ratio grows with skill and with the square root of breadth.**

   $$
   \mathrm{IR} \approx \mathrm{IC}\,\sqrt{\mathrm{BR}}
   $$

   The law is an ex ante relation for forecasts of equal skill whose errors are independent, used optimally and without constraints. As arithmetic, an IC of 0.05 needs 400 independent bets a year to reach an IR of 1, while an IC of 0.10 needs only 100. Because ICs are small in practice, breadth is often the more reachable lever, but only if the added bets really are independent.

2. **Squared information ratios add across independent sources.**

   $$
   \mathrm{IR}^2 = \sum_i \mathrm{IR}_i^2
   $$

   Each independent bet made with skill IC contributes $\mathrm{IC}^2$ to $\mathrm{IR}^2$, so $\mathrm{BR}$ such bets give $\mathrm{IR}^2 = \mathrm{BR}\cdot\mathrm{IC}^2$, which is result 1. The same additivity shows how much combining uncorrelated signals or strategies can raise the overall ratio.

3. **Value added depends on the square of the information ratio.** In the standard Grinold–Kahn mean-variance framework the manager maximizes $\mathrm{VA} = \alpha_P - \lambda_R\,\omega_P^2$, where $\lambda_R$ is aversion to residual risk. The optimum is

   $$
   \omega^* = \frac{\mathrm{IR}}{2\lambda_R}, \qquad \mathrm{VA}^* = \frac{\mathrm{IR}^2}{4\lambda_R} = \frac{\mathrm{IC}^2\,\mathrm{BR}}{4\lambda_R}.
   $$

   The IR is the single number that ranks strategies: whatever their risk aversion, investors prefer the higher IR and only differ in how much residual risk they take. Doubling IC quadruples value added, while doubling breadth only doubles it.

## Why it holds

The accompanying PDF, a CFA Institute technical appendix, carries out the derivation in matrix form. First, a standardized score with correlation IC to the residual return becomes an alpha by regression, $\alpha_n = \mathrm{IC}\cdot\omega_n\cdot z_n$, a rule Grinold later stated explicitly (1994). Second, maximizing $\alpha_P$ at a given residual risk gives active weights proportional to $\Omega^{-1}\alpha$, where $\Omega$ is the residual covariance matrix, and an optimal ratio $\mathrm{IR}^* = \sqrt{\alpha^\top \Omega^{-1} \alpha}$. Third, if residual returns are uncorrelated, $\Omega$ is diagonal and

$$
\mathrm{IR}^{*2} = \sum_{n=1}^{N}\left(\frac{\alpha_n}{\omega_n}\right)^2 = \mathrm{IC}^2 \sum_{n=1}^{N} z_n^2 \approx \mathrm{IC}^2\, N,
$$

since standardized scores satisfy $\sum_n z_n^2 \approx N$. Independent forecasts in later periods add further terms, which is why breadth counts bets per year rather than assets.

## In practice

- **Estimating the inputs:** IC is measured as the correlation between a signal and the subsequent residual return, cross-sectionally each period or over time. Breadth is harder, because forecasts that share a signal, overlap in horizon or bet on correlated assets are not independent. The CFA appendix defines breadth from the residual correlation matrix $\Pi$ as $\iota^\top \Pi^{-1} \iota$ ($\iota$ a vector of ones), which equals $N/(1+(N-1)\rho)$ under a constant pairwise correlation $\rho$, together with an upward adjustment to IC when $\rho > 0$.
- **Constraints:** long-only limits, turnover caps and similar constraints stop the portfolio from fully expressing the forecasts. The transfer-coefficient extension of Clarke, de Silva and Thorley (2002), $\mathrm{IR} = \mathrm{TC}\cdot\mathrm{IC}\sqrt{\mathrm{BR}}$ with $\mathrm{TC} \le 1$, measures how much is lost.
- **Bayesian reading:** $\alpha_n = \mathrm{IC}\cdot\omega_n\cdot z_n$ is the posterior mean of the residual return when signal and return are jointly normal with zero means. A weak signal is shrunk heavily toward zero, the same shrinkage a Bayesian or Kalman update applies to a noisy observation.
- **Options and volatility strategies:** breadth comes from the number of underlyings and of non-overlapping holding periods. Daily signals on 30-day positions overlap heavily, so counting each day as a bet overstates breadth. IC also varies over time, which adds risk the law ignores, so realized information ratios can fall well short of the formula.
