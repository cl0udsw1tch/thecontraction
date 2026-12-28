---
title: Quantitative Portfolio Management: The Art and Science of Statistical Arbitrage
year: 2021
basis: secondary
---

Isichenko, a theoretical physicist turned statistical-arbitrage portfolio manager, walks through the full pipeline of a quantitative equity book: market data, forecasting with statistical and machine learning, combining many forecasts, risk, trading costs, portfolio construction and simulation. It is mathematically fluent but informal, mixing short derivations with practitioner judgement, interview puzzles and stories from the trading floor, and it assumes comfort with linear algebra and statistics. It is in the library because it treats the two steps between signal and position, combining forecasts and optimizing against costs, as one problem, and that is where the app's Bayesian forecasts have to go.

## Scope

The publisher's table of contents lists seven chapters. Market data covers bars, corporate-action adjustments, and linear versus log returns. Forecasting, the longest chapter, covers point-in-time data and look-ahead; fundamental, event and alternative data; mean-reversion and momentum predictors; the statistics of learning (mutual information, Bayesian inference, bias–variance, generalization bounds); and a broad survey of machine learning, from shrinkage, kernel smoothers and Gaussian processes to boosting, online learning and overparameterized models. Forecast combining covers mean–variance combination, dimensionality reduction and the management of an alpha pool. Risk covers factor models, weighted PCA, crowding, liquidity and forecast uncertainty. Trading costs covers slippage, market impact under a linear impact model, and the cost of carry. Portfolio construction moves from single-period to multi-period mean–variance optimization with decaying impact and slippage, then covers capacity, forecast revision and uncertainty, the Kelly criterion and leverage, and intraday execution. A final chapter covers simulation, overfitting and bugs.

## Key results

1. **Many weak forecasts are combined like assets in a mean–variance portfolio.**

   $$
   f = \sum_{k=1}^{K} c_k f_k,\qquad \mathbf{c} \propto \mathbf{C}^{-1}\mathbf{m}
   $$

   Here $f_k$ are $K$ forecasts of next-period return, $m_k$ is the mean P&L of a portfolio that follows forecast $k$, and $\mathbf{C}$ is the covariance of those P&L streams; a closely related route is to regress realized returns on the forecasts. Correlated forecasts share weight instead of being counted twice, and a forecast that adds no independent information gets little weight however good it looks alone. Because $\mathbf{C}$ is estimated from short, noisy histories, the weights need regularization, through shrinkage or dimensionality reduction such as PCA or clustering. The book also weighs combining finished forecasts against feeding raw features into one model.

2. **With $N$ assets and $T$ observations, sample-covariance eigenvalues spread out, so they must be cleaned or shrunk.**

   $$
   \lambda_{\pm} = \sigma^2\left(1 \pm \sqrt{q}\right)^2,\qquad q = N/T,\qquad
   \hat{\mathbf{C}}_{\mathrm{sh}} = (1-\rho)\,\hat{\mathbf{C}} + \rho\,\mathbf{C}_{\mathrm{tgt}}
   $$

   This is the standard result behind the book's treatment of the curse of dimensionality. For independent returns with common variance $\sigma^2$, the eigenvalues of the sample covariance $\hat{\mathbf{C}}$ do not all equal $\sigma^2$ but, as $N$ and $T$ grow at fixed ratio $q$, fill the Marchenko–Pastur interval $[\lambda_-,\lambda_+]$. An optimizer that inverts $\hat{\mathbf{C}}$ bets most on the smallest eigenvalues, directions where risk looks low only by accident. Eigenvalue cleaning flattens the noise band, and linear shrinkage with weight $\rho\in[0,1]$ pulls the matrix toward a structured target $\mathbf{C}_{\mathrm{tgt}}$.

3. **A factor model makes the risk matrix cheap to invert and lets the optimizer hedge factors exactly.**

   $$
   \mathbf{C} = \mathbf{B}\mathbf{F}\mathbf{B}^\top + \mathbf{D},\qquad
   \mathbf{C}^{-1} = \mathbf{D}^{-1} - \mathbf{D}^{-1}\mathbf{B}\left(\mathbf{F}^{-1} + \mathbf{B}^\top\mathbf{D}^{-1}\mathbf{B}\right)^{-1}\mathbf{B}^\top\mathbf{D}^{-1}
   $$

   $\mathbf{B}$ is the $N\times K$ matrix of factor loadings, $\mathbf{F}$ the factor covariance and $\mathbf{D}$ the diagonal matrix of residual variances. The Woodbury identity, given in the book's appendix, reduces the mean–variance position $\mathbf{P}\propto\mathbf{C}^{-1}\mathbf{f}$ for a forecast vector $\mathbf{f}$ to a $K\times K$ inversion. Letting the factor variances grow without bound drives the optimal portfolio to zero factor exposure, $\mathbf{B}^\top\mathbf{P}=\mathbf{0}$, a hedged allocation that keeps only the residual part of the forecast. Factors can be fundamental or statistical, the latter from a (possibly weighted) PCA of returns.

4. **Proportional costs create a no-trade band, and quadratic impact costs mean trading only part of the way.** For one asset with forecast $f$, variance $\sigma^2$, risk aversion $k$, current position $P_0$, slippage $s$ per unit traded and impact cost $\lambda(P-P_0)^2$, the single-period problem is

   $$
   \max_P\ fP - \tfrac{k}{2}\sigma^2P^2 - s\,\lvert P-P_0\rvert - \lambda\,(P-P_0)^2 .
   $$

   It is optimal not to trade while $\lvert f - k\sigma^2P_0\rvert \le s$. Without slippage ($s=0$), the solution is

   $$
   P^* = P_0 + \frac{k\sigma^2}{k\sigma^2+2\lambda}\left(P_{\mathrm{M}} - P_0\right),\qquad P_{\mathrm{M}} = \frac{f}{k\sigma^2}.
   $$

   Slippage, the half-spread plus fees, is paid per unit traded regardless of size, so it opens a band around the current position where the expected gain does not cover the cost. Under a linear impact model the price moves in proportion to the trade, so the cost grows with its square, and the optimal trade closes a fixed fraction of the gap to the cost-free Markowitz target $P_{\mathrm{M}}$. The book extends this to multi-period problems in which impact decays exponentially after each trade.

5. **Long-run growth peaks at leverage equal to mean over variance.**

   $$
   g(L) \approx L\mu - \tfrac12 L^2\sigma^2,\qquad L^* = \frac{\mu}{\sigma^2},\qquad g(L^*) = \frac{\mu^2}{2\sigma^2} = \tfrac12\,\mathrm{SR}^2
   $$

   For a strategy with mean return $\mu$ and volatility $\sigma$ per period, and Sharpe ratio $\mathrm{SR}=\mu/\sigma$ on the same period, the growth rate $g$ of log-wealth at leverage $L$ is roughly quadratic. It peaks at the Kelly leverage $L^*$ and turns negative beyond $2L^*$. Because $\mu$ is estimated with large error and costs rise with leverage, $L^*$ is best read as an upper bound on sizing rather than a target.

## Where to start

- **Forecast combining:** the app has several Bayesian and Kalman signals, and mean–variance combination with shrinkage is the direct template for them. The alpha-pool guidelines (horizon and scaling, a measure of forecast uncertainty, correlation with existing forecasts) double as a checklist for each new signal.
- **Portfolio construction, especially forecast revision and forecast uncertainty:** how a forecast's error should shrink positions and how to avoid trading on every revision. This is the closest match to carrying a Kalman posterior variance through to position sizes.
- **Trading costs:** the split between slippage and impact, and the no-trade logic it implies, matter even more for options, whose spreads are wide.
- **Simulation:** look-ahead, overfitting and gaps between simulation and production, all worth checking the app's backtester against.
