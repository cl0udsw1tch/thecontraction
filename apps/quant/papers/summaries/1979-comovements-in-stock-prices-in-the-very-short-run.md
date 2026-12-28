---
title: Comovements in Stock Prices in the Very Short Run
year: 1979
basis: secondary
---

Does the correlation between two stocks' returns depend on the interval over which the returns are measured? Epps found that it does, and strongly. Among stocks in the same industry, correlations computed from short intraday returns are much smaller than those computed from daily returns, and they rise toward the long-horizon level as the interval lengthens. This horizon dependence of measured correlation is now called the Epps effect. Epps attributed it to lags in the way prices absorb information that bears on several stocks at once, so that short-interval returns capture only part of the eventual comovement.

## Setting

Let $p^{1}_t$ and $p^{2}_t$ be the log prices of two stocks, and let $r^{l}_{\Delta}(t) = p^{l}_{t} - p^{l}_{t-\Delta}$ be the return of stock $l$ over a sampling interval $\Delta$. The measured correlation at that interval, estimated from non-overlapping returns, is

$$
\rho(\Delta) = \frac{\operatorname{Cov}\big(r^{1}_{\Delta}, r^{2}_{\Delta}\big)}{\sqrt{\operatorname{Var}\big(r^{1}_{\Delta}\big)\operatorname{Var}\big(r^{2}_{\Delta}\big)}}.
$$

If both log prices were Brownian motions with constant correlation $\rho$, observed continuously, then $\rho(\Delta) = \rho$ for every $\Delta$. That is the benchmark the data violate. For the exposition below, divide time into short unit steps with one-step returns $r^{l}_t$, own variances $\sigma_l^2$ and cross-covariances $\gamma_{12}(\ell) = \operatorname{Cov}(r^{1}_t, r^{2}_{t+\ell})$, and measure $\Delta$ in steps. Assume that each stock's own returns are serially uncorrelated.

## Key results

1. **Measured correlation rises with the sampling interval and then levels off.**

   $$
   \rho(\Delta) \uparrow \rho_\infty \quad \text{as } \Delta \text{ increases}
   $$

   This is the empirical finding: correlations from intraday returns sit well below those from daily returns, and $\rho(\Delta)$ climbs toward a plateau $\rho_\infty$. Nothing about the companies changes with the sampling interval, so a short-interval correlation is a biased guide to the long-horizon relationship. The effect has since been documented in many markets.

2. **Covariance over an interval is a triangular-weighted sum of lagged cross-covariances.**

   $$
   \begin{aligned}
   \operatorname{Cov}\big(r^{1}_{\Delta}, r^{2}_{\Delta}\big) &= \sum_{|\ell|<\Delta} (\Delta - |\ell|)\,\gamma_{12}(\ell), \\
   \rho(\Delta) &= \frac{1}{\sigma_1\sigma_2}\sum_{|\ell|<\Delta}\Big(1 - \frac{|\ell|}{\Delta}\Big)\gamma_{12}(\ell).
   \end{aligned}
   $$

   The second line uses $\operatorname{Var}(r^{l}_{\Delta}) = \Delta\sigma_l^2$. At $\Delta = 1$ only the same-step term $\gamma_{12}(0)$ counts. As $\Delta$ grows, every lag gets full weight and $\rho(\Delta) \to \sum_\ell \gamma_{12}(\ell)/(\sigma_1\sigma_2)$, the long-run correlation. If one stock's response to shared news is spread over several steps, as in Epps's lagged-adjustment explanation, the lagged terms are typically positive and $\rho(\Delta)$ climbs with $\Delta$.

3. **Asynchronous trading alone produces the effect, as later work showed.** Suppose the efficient log prices are Brownian motions with volatilities $\sigma_l$ and correlation $\rho$, the stocks trade at independent Poisson times with rates $\lambda_l$, and each price is sampled at its last trade before each grid point. Let $A^{l}$ be the time since stock $l$'s last trade at a grid point. For $\Delta$ much longer than the typical wait between trades,

   $$
   \frac{\mathbb{E}\,[\text{measured covariance}]}{\rho\,\sigma_1\sigma_2 T} \approx 1 - \frac{\mathbb{E}\,|A^{1}-A^{2}|}{\Delta}, \qquad \mathbb{E}\,|A^{1}-A^{2}| = \frac{1}{\lambda_1}+\frac{1}{\lambda_2}-\frac{2}{\lambda_1+\lambda_2},
   $$

   where $T$ is the length of the sample. The variances are unaffected, so the correlation is attenuated by the same factor. With equal rates the relative bias is about $1/(\lambda\Delta)$, which is one over the expected number of trades per interval.

## Why it holds

The identity in result 2 is bookkeeping. The interval returns are sums of $\Delta$ one-step returns, so their covariance is a double sum of $\gamma_{12}(u-s)$ over steps $s$ and $u$ in the interval, and exactly $\Delta - |\ell|$ pairs are $\ell$ steps apart. For result 3, each stock's sampled returns still tile the timeline, so its realized variance is unbiased. At each grid point, though, the stretch between the two stocks' last trades belongs to the current return of one stock and the next return of the other, and its covariation is never matched. One such stretch, of expected length $\mathbb{E}\,|A^{1}-A^{2}|$, is lost per interval. Since $A^{l}$ is exponential with rate $\lambda_l$, the expected length follows from $\mathbb{E}\min(A^1,A^2) = 1/(\lambda_1+\lambda_2)$.

## In practice

- Correlations estimated at different sampling frequencies measure different things and should not be compared directly. A correlation matrix from fine intraday returns understates dependence, which leads to under-hedging and underestimates basket and index variance.
- For options, this matters most in correlation-sensitive trades such as dispersion. These compare index-implied variance with constituent variances through an implied correlation, and the realized benchmark must be measured at a horizon where $\rho(\Delta)$ has leveled off, or with an estimator robust to asynchrony such as Hayashi–Yoshida.
- The identity in result 2 also gives the classic fix of summing lead and lag cross-products, the idea behind Scholes–Williams and Dimson betas. Microstructure noise is a further contributor: it inflates high-frequency variances, which pushes the measured correlation down even when the covariance is unbiased.
- The lag structure $\gamma_{12}(\ell)$ behind the effect is itself a lead–lag signal. However, asynchronous sampling can create spurious lead–lag, so any such signal should be checked on asynchrony-robust estimates.
