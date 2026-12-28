---
title: The Price Impact of Order Book Events
year: 2014
basis: paper
---

Over a few seconds, what moves a stock's mid-price: trades, or the whole stream of limit orders, cancellations and trades at the best quotes? Cont, Kukanov and Stoikov find that one variable does most of the work. The order flow imbalance (OFI) nets every change in the best bid and ask queues, and mid-price changes are linear in it, with a slope inversely proportional to depth. Once OFI is known, trade imbalance and volume add little, and the square-root price–volume law can arise purely from aggregation.

## Setting

At each Level-I quote update $n$, the bid price is $P^B_n$ with a queue of $q^B_n$ shares, and the ask price is $P^A_n$ with a queue of $q^A_n$ shares. The update contributes

$$
e_n = \mathbf{1}_{\{P^B_n \ge P^B_{n-1}\}}\, q^B_n - \mathbf{1}_{\{P^B_n \le P^B_{n-1}\}}\, q^B_{n-1} - \mathbf{1}_{\{P^A_n \le P^A_{n-1}\}}\, q^A_n + \mathbf{1}_{\{P^A_n \ge P^A_{n-1}\}}\, q^A_{n-1}
$$

An unchanged bid contributes its queue change. An improved bid contributes the whole new queue, and a fallen bid minus the whole old one. The ask side has the opposite sign. A market sell and a cancelled buy of equal size therefore count the same. Let $N(t)$ be the number of updates in $[0,t]$ and $t_k$ a time grid. Then

$$
\mathrm{OFI}_k = \sum_{n=N(t_{k-1})+1}^{N(t_k)} e_n, \qquad \Delta P_k = \frac{P_k - P_{k-1}}{\delta}
$$

where $P_k$ is the mid-quote at $t_k$ and $\delta$ is the one-cent tick, so $\Delta P_k$ is in ticks. The data are TAQ quotes and trades for April 2010, consolidated into the national best bid and offer, for 50 randomly drawn S&P 500 stocks. The grid step is $t_k - t_{k-1} = 10$ seconds. Coefficients are re-estimated in each half-hour window $i$, and $\mathrm{AD}_i$ is that window's average best-quote depth, roughly the mean of $(q^B_n + q^A_n)/2$.

## Key results

1. **In a stylized book, the mid-price change equals OFI over twice the depth, up to rounding.**

$$
\Delta P = \frac{\mathrm{OFI}}{2D} + \epsilon, \qquad \mathrm{OFI} = L^b - C^b - M^s - L^s + C^s + M^b
$$

Suppose each level behind the best quotes holds $D$ shares and all limit orders $L$ and cancellations $C$ arrive at the best quotes, with $M$ the market orders and $b$, $s$ marking buys and sells. The bid then moves $\lceil (L^b - C^b - M^s)/D \rceil$ ticks and the ask $-\lceil (L^s - C^s - M^b)/D \rceil$, and averaging the two gives the mid-price change up to a rounding error $\epsilon$. Only each event's net effect on the queues matters, so impact is additive.

2. **Empirically, price changes are linear in OFI with a single coefficient.**

$$
\Delta P_k = \alpha_i + \beta_i\, \mathrm{OFI}_k + \epsilon_k
$$

Each stock has 273 half-hour windows, each with about 180 observations, and the regression is fitted by OLS in each one. The average $R^2$ is 65% and $\beta_i$ is significant in 97% of windows, while the intercept rarely is. Adding $\mathrm{OFI}_k|\mathrm{OFI}_k|$ only lifts $R^2$ to 68%, so impact is linear rather than concave. In a subsample test that drops price-changing events from OFI, $R^2$ still stays at 35–60%.

3. **The impact coefficient is inversely proportional to depth, which shapes intraday volatility.**

$$
\beta_i = \frac{c}{\mathrm{AD}_i^{\lambda}} + \nu_i, \qquad \operatorname{var}[\Delta P_k]_i = \beta_i^2 \operatorname{var}[\mathrm{OFI}_k]_i + \operatorname{var}[\epsilon_k]_i
$$

Across stocks $\hat\lambda$ averages 0.98, $\lambda = 1$ is not rejected for 35 of 50 stocks, and most $\hat c$ lie between 0.2 and 0.4, below the stylized $1/2$. At the open, depth is about half its daily average and $\beta$ about double, and impact is roughly five times its level at the close. Through the variance identity, this makes price volatility peak at the open. OFI variance peaks at the close instead, but low impact damps it there.

4. **OFI subsumes trade imbalance.** Let $\mathrm{TI}_k$ be buyer-initiated minus seller-initiated volume. The test regression is

$$
\Delta P_k = \alpha_{D,i} + \theta_{O,i}\, \mathrm{OFI}_k + \theta_{T,i}\, \mathrm{TI}_k + \epsilon_{D,k}
$$

Alone, OFI has an $R^2$ of 65% against 32% for TI. Together, TI's average $t$-statistic falls about fourfold, and $\theta_{T,i}$ is significant in only 31% of windows. OFI stays strongly significant throughout.

5. **A square-root price–volume law emerges from OFI.** Let $\mathrm{VOL}(T)$ be the volume traded over $[0,T)$. Assume events arrive at an average rate $\Lambda$ and the $e_n$ are i.i.d. with variance $\sigma^2$. Assume also that the traded size at each event (zero when no trade occurs) is i.i.d. with mean $\mu\pi$. Here $\pi$ is the share of events that are trades and $\mu$ is the mean trade size. Then

$$
\frac{\sqrt{\mu\pi}}{\sigma}\,\frac{\mathrm{OFI}(T)}{\sqrt{\mathrm{VOL}(T)}} \Rightarrow \xi \sim \mathcal{N}(0,1), \qquad \Delta P_k = \theta_k \sqrt{\mathrm{VOL}_k} + \epsilon_k
$$

with a random slope $\theta_k \sim \mathcal{N}(0, \beta_i^2 \sigma^2/(\mu\pi))$. So prices driven purely by OFI still look like a noisy square root of volume. Fitted volume exponents average 0.18. Volume also explains far less of $|\Delta P_k|$ than $|\mathrm{OFI}_k|$ does, with an average $R^2$ of 23% against 58%.

## Why it holds

By the law of large numbers, $\mathrm{VOL}(T)/N(T) \to \mu\pi$. By the central limit theorem, $\mathrm{OFI}(T)/(\sigma\sqrt{N(T)}) \Rightarrow \xi$, with Anscombe's lemma covering the random count $N(T)$. Dividing the second by the square root of the first cancels $N(T)$. Volume, a sum of positive sizes, grows like $N$, while OFI, a signed sum, grows like $\sqrt{N}$. Feeding that into the linear OFI law makes $\Delta P$ scale like $\sqrt{\mathrm{VOL}}$, with a Gaussian slope.

## In practice

- **Signal construction:** OFI is cheap to compute from Level-I quotes and explains short-horizon moves far better than trade signs or volume. The relation is contemporaneous, though, and the paper never tests lagged OFI as a forecast.
- **Execution:** impact per share scales like $1/\text{depth}$, so trading is cheapest when the book is deep and dearest near the open.
- **Kalman filtering:** because $\beta$ drifts with depth, $\Delta P_k = \beta_t\,\mathrm{OFI}_k + \epsilon_k$ suits a Kalman filter. $\beta_t$ can be a latent state that follows a random walk or is tied to $c/\mathrm{AD}_t$. The variance identity also gives a depth-based intraday volatility forecast.
- **Caveats:** the worst depth fits came from wide-spread, thin-book stocks, possibly because of hidden orders or depth behind the best quotes. Option books often look like that, so re-estimate before applying this to premiums. The results also depend on one-second TAQ timestamps and heuristic matching of trades to quotes.
