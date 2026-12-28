---
title: When Are Contrarian Profits Due to Stock Market Overreaction?
year: 1990
basis: paper
---

If buying last week's losers and selling last week's winners makes money, does that prove investors overreact? Lo and MacKinlay show that it does not. The expected profit of a simple contrarian portfolio splits exactly into three parts: an own-autocovariance part (the overreaction channel), a cross-autocovariance part (one stock's past return predicting another's), and a penalty for dispersion in mean returns. In weekly US returns about half the profit comes from cross-effects, mostly large stocks leading small ones.

## Setting

There are $N$ stocks with return vector $R_t = (R_{1t},\dots,R_{Nt})'$, assumed jointly covariance-stationary with mean $\mu = (\mu_1,\dots,\mu_N)'$ and autocovariance matrices $\Gamma_k = E[(R_{t-k}-\mu)(R_t-\mu)']$. The $(i,j)$ element $\gamma_{ij}(k)$ of $\Gamma_k$ is the covariance between stock $i$'s return $k$ periods ago and stock $j$'s return now. Let $\iota$ be an $N$-vector of ones, $R_{mt} = \iota' R_t/N$ the equal-weighted index, $\mu_m = \iota'\mu/N$ its mean, and $\operatorname{tr}$ the trace.

At time $t$ the contrarian portfolio holds stock $i$ with weight

$$
\omega_{it}(k) = -\frac{1}{N}\left(R_{i,t-k} - R_{m,t-k}\right),
$$

shorting the stocks that beat the index $k$ periods ago and buying those that lagged it, in proportion to the gap. The weights sum to zero, so the portfolio costs nothing to set up, and its profit is $\pi_t(k) = \sum_i \omega_{it}(k) R_{it}$. The data are weekly CRSP NYSE–AMEX returns from July 1962 to December 1987 (1,330 weeks).

## Key results

1. **Expected profit is the index autocovariance, minus the average own-autocovariance, minus the cross-sectional variance of mean returns.**

$$
E[\pi_t(k)] = \frac{\iota'\Gamma_k\iota}{N^2} - \frac{1}{N}\operatorname{tr}(\Gamma_k) - \frac{1}{N}\sum_{i=1}^N (\mu_i-\mu_m)^2
$$

The last term, written $\sigma^2(\mu)$, always works against the strategy because the strategy tends to short high-mean stocks. With i.i.d. returns the expected profit is $-\sigma^2(\mu) < 0$, so even random-walk prices allow strategies that lose money in expectation.

2. **The autocovariance part splits into a cross-effect $C_k$ and an own-effect $O_k$.**

$$
\begin{aligned}
E[\pi_t(k)] &= C_k + O_k - \sigma^2(\mu), \\
C_k &= \frac{1}{N^2}\left[\iota'\Gamma_k\iota - \operatorname{tr}(\Gamma_k)\right], \qquad O_k = -\frac{N-1}{N^2}\operatorname{tr}(\Gamma_k).
\end{aligned}
$$

$C_k$ uses only the off-diagonal elements of $\Gamma_k$ and $O_k$ only the diagonal ones. The paper calls their sum $L_k = C_k + O_k$ the profitability index. Overreaction (negative own-autocovariances) makes $O_k > 0$, but positive cross-autocovariances make $C_k > 0$ even when no stock can be predicted from its own past. In the paper's lead–lag example, $R_{it} = \mu_i + \beta_i\Lambda_{t-i} + \epsilon_{it}$ with a white-noise factor $\Lambda_t$ of variance $\sigma_\lambda^2$. Every stock is white noise, yet $L_k = \frac{\sigma_\lambda^2}{N^2}\sum_{i=1}^{N-k}\beta_i\beta_{i+k} > 0$. The converse also fails: a random walk plus a stationary AR(2) "fad" component can make $L_1 < 0$.

3. **A positively autocorrelated index combined with negatively autocorrelated stocks requires positive cross-autocorrelation.**

$$
\frac{\operatorname{Cov}[R_{m,t-1},R_{mt}]}{\operatorname{Var}[R_{mt}]} = \frac{\iota'\Gamma_1\iota - \operatorname{tr}(\Gamma_1)}{\iota'\Gamma_0\iota} + \frac{\operatorname{tr}(\Gamma_1)}{\iota'\Gamma_0\iota}
$$

The weekly equal-weighted index has a first-order autocorrelation of about 0.30 (standard error 0.046). Across 4,786 stocks, the average first-order autocorrelation is −0.034. That makes the second term negative, so the cross term accounts for all of the index's positive autocorrelation.

4. **A positively autocorrelated common factor plus bid–ask bounce cannot fit the data.** Take $R_{it} = \mu_i + \beta_i\Lambda_t + \eta_{it} + \epsilon_{it}$. The factor has autocovariance $\gamma_\lambda(k) > 0$, the bounce term satisfies $E[\eta_{it}\eta_{i,t+1}] = -s_i^2/4$ ($s_i$ is the percentage spread), and $\beta_m$ is the average beta. Then

$$
\begin{aligned}
L_1 &= -\frac{\gamma_\lambda(1)}{N}\sum_{i=1}^N(\beta_i-\beta_m)^2 + \frac{N-1}{N^2}\sum_{i=1}^N\frac{s_i^2}{4}, \\
L_k &= -\frac{\gamma_\lambda(k)}{N}\sum_{i=1}^N(\beta_i-\beta_m)^2, \quad k > 1.
\end{aligned}
$$

This model allows profits only at lag 1, and it implies a symmetric $\Gamma_k$. For 551 continuously listed stocks, estimated profits stay significantly positive at lags 2 to 4 in most portfolios. At lag 1, cross-effects supply 49.6% of profits for all stocks and 66.5% in the middle size quintile. The size-quintile autocorrelation matrices are sharply asymmetric: last week's largest-quintile return has a correlation of 0.276 with this week's smallest-quintile return, versus 0.020 the other way. These figures are from the 1989 working paper.

## Why it holds

Substituting the weights gives $\pi_t(k) = -\frac{1}{N}\sum_i R_{i,t-k}R_{it} + R_{m,t-k}R_{mt}$. Taking expectations, $E[R_{i,t-k}R_{it}] = \gamma_{ii}(k) + \mu_i^2$ and $E[R_{m,t-k}R_{mt}] = \iota'\Gamma_k\iota/N^2 + \mu_m^2$. The squared means combine into $-\left(\frac{1}{N}\sum_i\mu_i^2 - \mu_m^2\right) = -\sigma^2(\mu)$, which gives result 1. Result 2 then just separates the diagonal of $\Gamma_k$ from the rest of $\iota'\Gamma_k\iota$.

## In practice

- Estimation uses sample versions of $C_k$ and $O_k$, with Newey–West standard errors (8 lags) that allow heteroskedastic, weakly dependent returns. At higher lags $\hat C_k$ and $\hat O_k$ are each insignificant while their sum stays significant, which suggests the two estimators are negatively correlated.
- For signal construction, treat the decomposition as a diagnostic. Before reading a cross-sectional reversal backtest as evidence that individual names mean-revert, check how much of the profit comes from lead–lag cross-terms. A vector autoregression or multivariate Kalman filter, in which lagged large-cap returns predict small-cap returns, exploits those cross-terms directly.
- The paper measures expected profit only. It does not adjust for risk or transaction costs. Turnover is weekly, and the Lehmann (1988) evidence the authors cite suggests that in some cases a one-way cost of 0.40% leaves a similar strategy profitable only about half the time. Requiring continuous listing adds survivorship bias, though results for the two half-sample periods look alike. Non-synchronous trading also creates positive cross-effects, but the authors cite companion work showing it cannot explain their size.
