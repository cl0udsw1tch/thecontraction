---
title: Continuous Auctions and Insider Trading
year: 1985
basis: secondary
---

How does a trader with private information about an asset's value exploit it when market makers see only total order flow, and how quickly does that information reach the price? Kyle's answer is a linear equilibrium. The insider hides among noise traders and trades gradually, and market makers set the price to the expected value given order flow. Each unit of net order flow moves the price by a constant, now called Kyle's lambda, whose inverse is market depth. When trading is continuous, information enters the price at a constant rate and is fully reflected by the end.

## Setting

A single risky asset pays a liquidation value $v \sim \mathcal{N}(p_0, \Sigma_0)$ when trading ends. Three kinds of trader take part:

- One risk-neutral insider observes $v$ and submits a market order $x$ to maximize expected profit $\mathbb{E}[(v - p)\,x]$.
- Noise traders submit $u \sim \mathcal{N}(0, \sigma_u^2)$, independent of $v$.
- Competitive, risk-neutral market makers see only total order flow $y = x + u$. They set $p = \mathbb{E}[v \mid y]$ and earn zero expected profit.

In the dynamic versions, trading runs over $t \in [0,1]$, either in $N$ sequential auctions or, in the limit, continuously. In the continuous case, noise trading is a Brownian motion with variance $\sigma_u^2$ per unit time. $\Sigma(t)$ is the market makers' posterior variance of $v$ at time $t$. Kyle also named three dimensions of liquidity. *Tightness* is the cost of reversing a position quickly, and *depth* is the order flow needed to move the price a given amount. *Resiliency* is how fast the price recovers from an uninformative shock.

## Key results

1. **A single auction has a unique linear equilibrium. The insider trades in proportion to his edge, and the price is linear in order flow.**

$$
x = \beta (v - p_0), \qquad p = p_0 + \lambda y, \qquad \beta = \sqrt{\frac{\sigma_u^2}{\Sigma_0}}, \qquad \lambda = \frac{1}{2}\sqrt{\frac{\Sigma_0}{\sigma_u^2}}
$$

$\beta$ is the insider's trading intensity, not a regression slope. He trades harder when there is more noise to hide in and less hard when value is more uncertain, and the impact $\lambda$ moves the opposite way. Depth $1/\lambda$ therefore grows with noise volume relative to the insider's informational advantage.

2. **Half the private information reaches the price, regardless of how much noise there is.**

$$
\operatorname{Var}(v \mid y) = \frac{\Sigma_0}{2}, \qquad \mathbb{E}[\pi] = \frac{1}{2}\sqrt{\Sigma_0\, \sigma_u^2}
$$

The insider scales his trading with noise volume so that the informativeness of order flow does not depend on $\sigma_u$. More noise therefore does not make prices less informative. It raises the insider's expected profit $\pi$ instead, and because market makers break even, that profit equals the noise traders' expected loss.

3. **With continuous trading, depth is constant over time and information is revealed at a constant rate.**

$$
\begin{aligned}
dx(t) &= \beta(t)\,\big(v - p(t)\big)\,dt, & \beta(t) &= \frac{\sigma_u}{\Sigma_0^{1/2}\,(1-t)}, \\
dp(t) &= \lambda\, dy(t), & \lambda &= \frac{\Sigma_0^{1/2}}{\sigma_u}, \\
\Sigma(t) &= (1-t)\,\Sigma_0, & \mathbb{E}[\pi] &= \Sigma_0^{1/2}\,\sigma_u
\end{aligned}
$$

Kyle obtains this as the limit of the sequential-auction equilibrium as auctions become more frequent. The insider trades at a finite rate, never in blocks, and more aggressively as the deadline nears, so by $t = 1$ the posterior variance is zero and all his information is in the price. To market makers, order flow looks like pure noise, so the price is a martingale with constant variance rate $\lambda^2 \sigma_u^2 = \Sigma_0$. Continuous trading doubles the insider's expected profit relative to a single auction.

## Why it holds

In the single auction, take the pricing rule as given. The insider's expected profit is $(v - p_0)x - \lambda x^2$, which is maximized at $x = (v - p_0)/(2\lambda)$, so $\beta = 1/(2\lambda)$. Now take the insider's rule as given. The market makers' conditional expectation is a linear projection:

$$
\lambda = \frac{\operatorname{Cov}(v, y)}{\operatorname{Var}(y)} = \frac{\beta \Sigma_0}{\beta^2 \Sigma_0 + \sigma_u^2}
$$

Solving both conditions gives $\beta^2 \Sigma_0 = \sigma_u^2$: the insider's order flow has exactly the noise's variance, and the other formulas follow. This is a Bayesian update. The price is the posterior mean, $\lambda$ is the Kalman gain, and the posterior variance is $\Sigma_0 - \lambda^2 \operatorname{Var}(y) = \Sigma_0/2$. Continuous time gives a Kalman–Bucy filter, with gain $\lambda(t) = \beta(t)\Sigma(t)/\sigma_u^2$ and variance dynamics $d\Sigma/dt = -\beta(t)^2 \Sigma(t)^2/\sigma_u^2$. If impact were predictably cheaper at some times, the insider would shift his trading there, so in equilibrium $\lambda$ is constant. With $\Sigma(1) = 0$, that makes $\Sigma(t)$ decline linearly.

## In practice

- **Estimating impact:** Kyle's lambda is usually estimated as the slope of short-horizon price changes on signed order flow. Order-flow-imbalance regressions are reduced-form versions of this, with observed depth standing in for $1/\lambda$.
- **Bayesian filtering:** the model is a template for treating a price as the posterior mean of a latent value, updated by order flow through a gain set by prior uncertainty relative to noise. The twist is that the informed side shapes the signal it gives away.
- **Execution with a view:** spread trades out, scale aggressiveness with uninformed volume, and speed up as the information's deadline nears. A single block concedes more impact.
- **Caveats:** the model assumes Gaussian values, one risk-neutral insider, one asset, exogenous noise traders, no spread and no inventory risk. Its impact is permanent and linear, whereas empirical impact is partly transient and concave in size. Treat lambda as a local, time-varying quantity.
