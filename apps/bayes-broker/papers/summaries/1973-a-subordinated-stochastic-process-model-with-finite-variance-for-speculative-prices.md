---
title: A Subordinated Stochastic Process Model with Finite Variance for Speculative Prices
year: 1973
basis: secondary
---

Speculative price changes have fatter tails than a normal distribution. Mandelbrot and Fama had explained this with stable Paretian laws, which have infinite variance. Clark asks whether fat tails really require infinite variance, and answers no. If prices follow a Brownian motion that runs on a random clock driven by the flow of trading and information, price changes are a mixture of normals: fat-tailed, but with finite variance. Trading volume serves as an observable proxy for that clock.

## Setting

Let $X(t)$ be the price at calendar time $t$; Clark studies its changes over fixed intervals such as a day. Let $Y(\tau)$ be a process indexed by *operational time* $\tau$, with independent, stationary Gaussian increments of mean zero and variance $\sigma^2$ per unit of $\tau$. Let $T(t)$ be a nondecreasing directing process (the clock) with independent, nonnegative increments, independent of $Y$. It measures how much operational time has elapsed by calendar time $t$. The price is the subordinated process

$$
X(t) = Y\big(T(t)\big).
$$

Write $\Delta X$ for the price change over one interval and $v$ for the clock's increment over the same interval, with distribution function $F$. Clark's data are daily cotton futures prices, with daily trading volume as the empirical counterpart of $v$. Below, $\kappa$ denotes kurtosis, and $\mu_v$ and $s^2$ are the mean and variance of $\log v$.

## Key results

1. **Given the clock, price changes are normal; unconditionally they are a variance mixture of normals.**

   $$
   \Delta X \mid v \sim \mathcal{N}(0,\,\sigma^2 v), \qquad f(x) = \int_0^\infty \frac{1}{\sqrt{2\pi\sigma^2 v}}\,\exp\Big(-\frac{x^2}{2\sigma^2 v}\Big)\,dF(v),
   $$

   where $f$ is the unconditional density of $\Delta X$. Busy days draw from a wide normal and quiet days from a narrow one. Pooling them gives a sharper peak and fatter tails than any single normal. Because both $Y$ and the clock have independent increments, successive price changes stay independent.

2. **The variance is finite whenever the clock's increment has a finite mean, and excess kurtosis is set by how dispersed the clock is.**

   $$
   \operatorname{Var}(\Delta X) = \sigma^2\,\mathbb{E}[v], \qquad \kappa = \frac{\mathbb{E}[\Delta X^4]}{\operatorname{Var}(\Delta X)^2} = 3\,\frac{\mathbb{E}[v^2]}{\mathbb{E}[v]^2} = 3\Big(1 + \frac{\operatorname{Var}(v)}{\mathbb{E}[v]^2}\Big).
   $$

   The kurtosis exceeds the normal value of 3 whenever $v$ is random, and it is finite whenever $v$ has a finite second moment. So fat tails need only a variable clock, not infinite variance. Stable laws are the limiting case. Mandelbrot and Taylor had obtained them by subordinating Brownian motion to a clock whose increments have infinite mean, and that is what makes the variance infinite.

3. **A lognormal clock gives a finite-variance alternative that fits better than the stable law.**

   $$
   \log v \sim \mathcal{N}(\mu_v,\,s^2) \quad\Longrightarrow\quad \kappa = 3\,e^{s^2} .
   $$

   The lognormal–normal mixture has all moments finite, and its kurtosis rises with the dispersion $s^2$ of the log clock. Fitted to cotton futures price changes, it describes them better than the stable Paretian distribution. With volume as the clock, the model's main testable implication is a close positive link between price variability and trading volume.

## Why it holds

A day's price change is the sum of many small moves, one for each transaction or piece of news. Given the number of such events, the central limit theorem makes the sum roughly normal, with variance proportional to the number of events. Because that number varies from day to day, the unconditional law is a mixture over it. Subordination, in Bochner's sense, formalizes this by running one independent-increment process on a random, increasing clock. The tails of the price change come from the tails of the clock. A clock with a finite mean gives price changes with finite variance; only a clock with an infinite mean, as in the stable case, gives infinite variance.

## In practice

- **Volatility as a clock.** Clark's directing process is the ancestor of stochastic volatility. Replace volume by integrated variance, and conditional normality predicts that returns divided by realized volatility should be close to Gaussian, which later realized-volatility studies found to hold approximately. Clark's clock has independent increments, so it explains fat tails but not volatility clustering. Modern stochastic volatility models add that persistence to the clock.
- **Sampling in trading time.** Bars built from volume or trade counts, rather than fixed clock intervals, sample the process closer to operational time. Their returns tend to be closer to Gaussian, which suits signals and filters that assume normal innovations. Volume is still only an imperfect proxy for the true clock.
- **Bayesian and Kalman filtering.** As a scale mixture of normals, the observation is Gaussian given a latent variance, so a Kalman update is exact conditional on that variance. Putting an inverse-gamma distribution on the variance yields Student-t errors, a standard way to make a filter robust to fat-tailed price shocks.
- **Options.** The same mixing structure underlies a standard result: when volatility is independent of price shocks, an option's value is the Black–Scholes price averaged over the distribution of integrated variance. Clark's clock plays the role of that integrated variance.
