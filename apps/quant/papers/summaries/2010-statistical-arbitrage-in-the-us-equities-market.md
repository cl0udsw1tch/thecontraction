---
title: Statistical Arbitrage in the US Equities Market
year: 2010
basis: paper
---

Can a market-neutral book that bets on stock-specific price deviations reverting make money after costs? Avellaneda and Lee remove each stock's systematic return, using either PCA "eigenportfolios" or sector ETFs as factors. They model the accumulated residual as an Ornstein–Uhlenbeck process and trade when it sits far from equilibrium. In backtests on US stocks above USD 1 billion in market cap, a 15-factor PCA version earns a Sharpe ratio of about 1.44 over 1997–2007 after costs, but performance weakens after 2002.

## Setting

Daily stock returns $R_i$ are decomposed against $m$ factor returns $F_j$ into factor loadings $\beta_{ij}$ and a residual $\tilde R_i$:

$$
R_i = \sum_{j=1}^m \beta_{ij}F_j + \tilde R_i.
$$

A book with dollar positions $Q_i$ is market-neutral when $\sum_i \beta_{ij}Q_i = 0$ for every factor $j$. Its return $\sum_i Q_i\tilde R_i$ then depends only on the residuals.

PCA factors come from $\rho$, the empirical correlation matrix of standardized returns over the past 252 days. It has eigenvalues $\lambda_1 > \lambda_2 \ge \dots \ge \lambda_N \ge 0$ and eigenvectors $v^{(j)}$. Eigenportfolio $j$ holds $v_i^{(j)}/\bar\sigma_i$ in stock $i$, where $\bar\sigma_i$ is that stock's return volatility, so its return on day $k$ is

$$
F_{jk} = \sum_{i=1}^N \frac{v_i^{(j)}}{\bar\sigma_i}R_{ik}.
$$

Eigenportfolio returns are uncorrelated. The first resembles the market portfolio and the next few are long–short sector bets. The ETF alternative regresses each stock on one of 15 sector ETFs.

In continuous time, with stock price $S_i$ and factor price levels $I_j$,

$$
\frac{dS_i}{S_i} = \alpha_i\,dt + \sum_{j=1}^m \beta_{ij}\frac{dI_j}{I_j} + dX_i,
$$

where $\alpha_i$ is the idiosyncratic drift and $X_i$ is the cumulative residual.

## Key results

1. **The residual follows an OU process whose stationary distribution is Gaussian with variance $\sigma_i^2/2\kappa_i$.**

$$
dX_i = \kappa_i(m_i - X_i)\,dt + \sigma_i\,dW_i, \qquad E[X_i] = m_i, \quad \operatorname{Var}[X_i] = \frac{\sigma_i^2}{2\kappa_i}.
$$

Here $W_i$ is a Brownian motion, $\kappa_i$ is the speed of reversion and $m_i$ is the equilibrium level. A position long USD 1 of the stock and short $\beta_{ij}$ dollars of each factor has expected return $\alpha_i\,dt + \kappa_i(m_i - X_i)\,dt$, so a high $X_i$ forecasts a fall. Parameters are fitted on a 60-day window ($T_1 = 60/252$). A stock is traded only if its reversion time $\tau_i = 1/\kappa_i$ is under half that window, which means $\kappa_i > 252/30 \approx 8.4$.

2. **Trades are triggered by the s-score, the residual's distance from equilibrium measured in stationary standard deviations.**

$$
s_i = \frac{X_i(t) - m_i}{\sigma_{eq,i}}, \qquad \sigma_{eq,i} = \frac{\sigma_i}{\sqrt{2\kappa_i}}.
$$

The rule opens a long when $s_i < -1.25$ and a short when $s_i > 1.25$. It closes a short when $s_i < 0.75$ and a long when $s_i > -0.50$. The same cutoffs, calibrated on early-2000s simulations, apply to every stock, and positions are all-or-nothing. Adding the drift gives a modified score $s_i - \alpha_i/(\kappa_i\sigma_{eq,i})$ with a built-in momentum tilt. At typical parameter values the shift is only about 0.3, so the backtests ignore it.

3. **Rescaling returns by volume ("trading time") discounts moves made on heavy volume.**

$$
R^{V}_t = R_t \cdot \frac{\langle \delta V\rangle}{V(t+\Delta t) - V(t)}
$$

$V$ is cumulative share volume, and $\langle\delta V\rangle$ is average daily volume over a trailing 10-day window. A rally on unusually high volume shrinks and is less likely to trigger a short. This clearly helps the ETF strategy, which reaches a Sharpe ratio of 1.51 over 2003–2007, but adds little to PCA.

4. **The number of factors needed changes over time, and using too many turns the strategy into noise trading.**

$$
\sum_{j=1}^{m}\lambda_j \ge c\,\operatorname{tr}(\rho) = c\,N
$$

The variable-factor version keeps enough eigenportfolios to explain a fraction $c$ of total variance. At $c = 55\%$ the factor count moves inversely with the VIX: few factors in late 2002 and mid-2007, many in calm 2004–2006. This version nearly matches fixed 15-factor PCA, while $c = 75\%$ loses steadily because the small residuals cannot cover costs. With 5 bp per trade costs and 2+2 leverage, 15-factor PCA earns 1.44 over 1997–2007 but only about 0.9 in 2003–2007. Synthetic sector ETFs earn about 1.1. In August 2007 the PCA strategies fell about 5% and the ETF strategies about 10%. All figures are from the 2009 draft.

## Why it holds

The OU process has an exact AR(1) form. Over one day, $\Delta t = 1/252$, it gives $X_{n+1} = a + bX_n + \zeta_{n+1}$, with $b = e^{-\kappa\Delta t}$, $a = m(1-b)$ and noise variance $\operatorname{Var}(\zeta) = \sigma^2(1-e^{-2\kappa\Delta t})/2\kappa$. So the method regresses 60 daily stock returns on factor returns, sums the residuals $\epsilon_j$ into $X_k = \sum_{j\le k}\epsilon_j$, fits the AR(1) and inverts:

$$
\kappa = -252\ln b, \qquad m = \frac{a}{1-b}, \qquad \sigma_{eq} = \sqrt{\frac{\operatorname{Var}(\zeta)}{1-b^2}}.
$$

In-sample regression residuals sum to zero, so $X_{60} = 0$ and the current score is $s = -m/\sigma_{eq}$. The condition $\kappa > 8.4$ becomes $b < 0.9672$. Subtracting the cross-sectional average of $a/(1-b)$ from each stock's $m$ improved results.

## In practice

- This is a linear-Gaussian state-space model. The AR(1) on cumulative residuals can run as a Kalman filter that updates $a$, $b$ and the betas recursively instead of refitting a hard 60-day window, with the s-score as a standardized filtered state.
- Fitting betas and the OU process on the same window forces $X_{60} = 0$, so the score comes entirely from the fitted mean $m$. The windows can differ, for example 90 days for the regression and 60 for the process.
- Backtests trade at the close with 10 bp round-trip costs and no market impact. The August 2007 drawdown shows crowding risk: when many similar books unwind together, residuals move against all of them at once. The factor count works as a regime variable, since mean reversion did best when a few factors explained most of the variance.
