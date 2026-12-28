---
title: On Covariance Estimation of Non-synchronously Observed Diffusion Processes
year: 2005
basis: secondary
---

When two assets are observed at different, irregular times, how should the covariance of their returns be estimated from tick data? The common practice of interpolating both series onto a shared grid and then computing realized covariance is biased. Hayashi and Yoshida propose an estimator that avoids synchronization altogether: add up the products of every pair of returns whose observation intervals overlap. It is consistent for the integrated covariance as both sampling schemes become dense, needs no grid or tuning parameter, and reduces to ordinary realized covariance when the observations happen to be synchronous.

## Setting

Two Itô processes evolve on $[0,T]$:

$$
dX^{l}_t = \mu^{l}_t\,dt + \sigma^{l}_t\,dW^{l}_t, \qquad l = 1,2, \qquad d\langle W^{1},W^{2}\rangle_t = \rho_t\,dt,
$$

with drifts $\mu^l$, volatilities $\sigma^l$, and instantaneous correlation $\rho_t$ between the Brownian motions $W^1$ and $W^2$. The target is the integrated covariance

$$
\langle X^{1},X^{2}\rangle_T = \int_0^T \sigma^{1}_t\sigma^{2}_t\rho_t\,dt.
$$

$X^{1}$ is observed at times $0 = s_0 < s_1 < \cdots < s_m = T$ and $X^{2}$ at times $0 = t_0 < t_1 < \cdots < t_k = T$. These define intervals $I^{i} = (s_{i-1}, s_i]$ and $J^{j} = (t_{j-1}, t_j]$, and increments $\Delta X^{1}(I^{i}) = X^{1}_{s_i} - X^{1}_{s_{i-1}}$ and $\Delta X^{2}(J^{j}) = X^{2}_{t_j} - X^{2}_{t_{j-1}}$. The mesh $r_n$ is the longest of all these intervals, and the asymptotics take $r_n \to 0$. The sampling times may be random but are taken to be independent of the price processes.

## Key results

1. **The estimator sums the products of all pairs of returns whose intervals overlap.**

   $$
   U_n = \sum_{i,j} \Delta X^{1}(I^{i})\,\Delta X^{2}(J^{j})\,\mathbf{1}\{I^{i}\cap J^{j} \neq \varnothing\}
   $$

   It uses no interpolation and no common grid, and it discards no observation. Summing over $j$ first gives an equivalent form:

   $$
   U_n = \sum_{i} \Delta X^{1}(I^{i})\,\big(X^{2}_{t_{r(i)}} - X^{2}_{t_{l(i)}}\big),
   $$

   where $t_{l(i)}$ is the last observation time of $X^2$ at or before $s_{i-1}$, and $t_{r(i)}$ is the first at or after $s_i$. Each return of the first asset is multiplied by the second asset's return over the shortest span between two of its own observation times that covers $I^i$. When the two grids coincide, only the pairs with $i = j$ overlap, and $U_n$ is the usual realized covariance.

2. **It is unbiased when there is no drift, and consistent as the mesh shrinks.**

   $$
   \mathbb{E}\,[U_n] = \mathbb{E}\,\langle X^{1},X^{2}\rangle_T \ \text{ if } \mu^{1} = \mu^{2} = 0, \qquad U_n \xrightarrow{\ P\ } \langle X^{1},X^{2}\rangle_T \ \text{ as } r_n \to 0
   $$

   Unbiasedness holds for any sampling pattern that is independent of the prices, however irregular. Consistency holds as soon as the mesh vanishes, under regularity conditions on the coefficients. The two assets can be sampled at very different rates. Later work by the authors established asymptotic normality.

3. **Synchronizing first is not harmless: previous-tick realized covariance is biased toward zero.** Let $\tilde X^{l}_u$ be the last observed value of $X^{l}$ at or before time $u$, and define

   $$
   \widehat{V}_h = \sum_{q=1}^{\lfloor T/h \rfloor} \big(\tilde X^{1}_{qh} - \tilde X^{1}_{(q-1)h}\big)\big(\tilde X^{2}_{qh} - \tilde X^{2}_{(q-1)h}\big)
   $$

   Near each grid point $qh$, the two assets' last observations usually fall at different times, and the covariation between them lands in different grid returns for the two assets, so it is lost. The lost share is roughly the typical gap between those times divided by $h$. Refining the grid makes the bias worse, and as $h \to 0$ the estimate tends to zero. This is the mechanical part of the Epps effect, which $U_n$ avoids by never splitting an overlapping pair.

## Why it holds

Split each increment into a drift part and a martingale part. For martingale increments over two intervals that do not overlap, the product has mean zero. For an overlapping pair, the expected product is the expected covariation accumulated on $I^i \cap J^j$. Every instant of $(0,T]$ lies in exactly one $I^i$ and exactly one $J^j$, and those two intervals overlap, so the intersections of overlapping pairs partition $(0,T]$:

$$
\sum_{i,j:\ I^{i}\cap J^{j}\neq\varnothing} \int_{I^{i}\cap J^{j}} \sigma^{1}_t\sigma^{2}_t\rho_t\,dt = \int_0^T \sigma^{1}_t\sigma^{2}_t\rho_t\,dt
$$

Summing gives unbiasedness. The estimation error is a sum of mean-zero terms built from products of increments over short intervals, plus drift terms, and its variance shrinks with the mesh, which gives consistency. Previous-tick synchronization breaks exactly this partition, because it pairs grid returns by index rather than by overlap.

## In practice

- Use it for cross-asset covariance and correlation from raw ticks without choosing a grid, for example hedge ratios between a future and an ETF. For a correlation, divide $U_n$ by the square root of the two assets' realized variances, each computed on its own full tick series.
- It is not robust to microstructure noise. Noise independent across assets leaves it unbiased but inflates its variance as sampling gets finer; noise correlated across assets, or with the efficient price, can bias it. Pre-averaging returns first, or thinning the data, are common remedies.
- A covariance matrix built pair by pair need not be positive semidefinite, so project or shrink it before using it in portfolio optimization or as a Kalman filter's observation covariance.
- Shifting one series in time and maximizing the size of the overlap cross-product over the shift gives the lead–lag estimator of Hoffmann, Rosenbaum and Yoshida, a direct route to cross-asset signals. $U_n$ is also the natural model-free benchmark for a Bayesian filter that treats asynchronous ticks as partial observations of a latent multivariate price.
