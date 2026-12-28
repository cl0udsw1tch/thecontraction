---
title: Empirical Market Microstructure: The Institutions, Economics, and Econometrics of Securities Trading
year: 2007
basis: secondary
---

Hasbrouck's compact graduate text connects microstructure theory to the time-series econometrics of trade and quote data. Each economic model, from bid–ask bounce and sequential trade to strategic insiders and dealer inventories, is mapped to a linear statistical representation: moving-average, autoregressive, vector autoregressive or cointegrated. The recurring device splits an observed price into a random-walk efficient price plus a stationary error caused by trading. That is the state-space view a Kalman filter on option and underlying prices takes, which is why the book is here.

## Scope

There are fifteen chapters and an appendix on US equity markets:

- institutions: trading mechanisms such as limit order books, floors, dealers, auctions and crossing networks
- the Roll model and the univariate time-series tools it calls for: stationarity, moving-average and autoregressive models, forecasting and estimation
- information models: sequential trade, the probability of informed trading (PIN), and strategic trade with one or several rounds
- the econometric core: a generalized Roll model, the pricing error, general random-walk decompositions, and multivariate models of trades and prices, with practical issues such as signing trades and event versus clock time
- multiple securities and prices: cointegration and error-correction models
- dealer inventories, limit order markets and depth
- trading costs, measured by the implementation shortfall, and execution strategies for splitting and placing orders

The author's site has programs, exercise solutions, corrigenda and a note on estimating the Roll model by Gibbs sampling.

## Key results

1. **Bid–ask bounce makes trade-price changes a first-order moving average, and their autocovariance identifies the spread (the Roll model).**

   $$
   \begin{aligned}
   m_t &= m_{t-1} + u_t, \qquad p_t = m_t + c\,q_t,\\
   \operatorname{Var}(\Delta p_t) &= \sigma_u^2 + 2c^2, \qquad \operatorname{Cov}(\Delta p_t, \Delta p_{t-1}) = -c^2
   \end{aligned}
   $$

   Here $m_t$ is the efficient price, $u_t$ the public-information shock with variance $\sigma_u^2$, $q_t = \pm 1$ the trade direction (independent and equally likely), and $c$ the half-spread. Autocovariances beyond lag one vanish, so $c = \sqrt{-\operatorname{Cov}(\Delta p_t, \Delta p_{t-1})}$. The estimate fails when the sample autocovariance comes out positive.

2. **In a sequential trade model, quotes are conditional expectations of value, and the spread comes purely from adverse selection.**

   $$
   A = \mathbb{E}[V \mid \text{buy}], \qquad B = \mathbb{E}[V \mid \text{sell}], \qquad A - B = \mu\,(\overline{V} - \underline{V}) \ \text{ if } \Pr(V = \overline{V}) = \tfrac12
   $$

   $V$ is either $\underline{V}$ or $\overline{V}$, a fraction $\mu$ of arriving traders is informed, and the uninformed buy or sell with equal probability. A competitive dealer earns zero expected profit on each trade. Beliefs update by Bayes' rule after each trade, so quotes form a martingale, and the spread narrows as information is revealed.

3. **The probability of informed trading is the expected share of orders from informed traders.**

   $$
   \text{PIN} = \frac{\alpha\mu}{\alpha\mu + 2\varepsilon}
   $$

   Each day an information event occurs with probability $\alpha$. On such days informed orders arrive on the news side at Poisson rate $\mu$, while uninformed buys and sells arrive at rate $\varepsilon$ each. Daily buy and sell counts then form a Poisson mixture, estimated by maximum likelihood.

4. **With a strategic insider, price impact is linear in net order flow, and half the private information reaches the price (the single-period Kyle model).**

   $$
   x = \beta\,(v - p_0), \qquad p = p_0 + \lambda\,(x + u), \qquad \beta = \frac{\sigma_u}{\sqrt{\Sigma_0}}, \qquad \lambda = \frac{\sqrt{\Sigma_0}}{2\,\sigma_u}
   $$

   The value $v$ has mean $p_0$ and variance $\Sigma_0$, the insider submits $x$, noise traders submit $u$ with variance $\sigma_u^2$, and the market-maker sets $p = \mathbb{E}[v \mid x + u]$. Impact $\lambda$ rises with private information and falls with noise trading, and $\operatorname{Var}(v \mid x+u) = \Sigma_0/2$. With several rounds, information enters prices gradually.

5. **When trades carry information, the efficient price absorbs part of each trade, and its variance is identified from prices alone.**

   $$
   \begin{aligned}
   m_t &= m_{t-1} + \lambda q_t + u_t, \qquad \Delta p_t = (c+\lambda)\,q_t - c\,q_{t-1} + u_t,\\
   \Delta p_t &= \theta(L)\,\varepsilon_t \;\Longrightarrow\; \sigma_w^2 = \Big(\sum_{k\ge 0}\theta_k\Big)^{2}\sigma_\varepsilon^2
   \end{aligned}
   $$

   The first line generalizes the Roll model. Price changes alone are still a first-order moving average and cannot separate $c$, $\lambda$ and $\sigma_u^2$, but adding trade data can. More generally, write $\Delta p_t$ as a moving average of its innovations $\varepsilon_t$, with lag polynomial $\theta(L)$. The variance $\sigma_w^2$ of the random-walk component is then pinned down. The pricing error $p_t - m_t$ is not identified, and estimating $m_t$ from past prices is a filtering problem.

6. **A vector autoregression of quote changes and trades measures the permanent price impact of a trade (Hasbrouck's VAR).**

   $$
   \begin{aligned}
   r_t &= \sum_{i\ge 1} a_i\, r_{t-i} + \sum_{i\ge 0} b_i\, x_{t-i} + v_{1,t},\\
   x_t &= \sum_{i\ge 1} g_i\, r_{t-i} + \sum_{i\ge 1} h_i\, x_{t-i} + v_{2,t}
   \end{aligned}
   $$

   Here $r_t$ is the change in the quote midpoint and $x_t$ the signed trade. Including $x_t$ in the return equation assumes trades come before the quote revisions they cause. The cumulative response of $r$ to a trade innovation $v_{2,t}$ is the trade's permanent impact. Inverting the system gives the random-walk variance and the share of it due to trades, a measure of how informative trading is.

## Where to start

- **The Roll and generalized Roll chapters, with random-walk decompositions:** efficient price plus trade-driven error is a ready-made state-space model for option mid-quotes and the underlying.
- **Multivariate linear models:** impulse responses of quotes to trades give impact-adjusted order-flow signals. The implementation issues (signing, event time, midpoints versus trade prices) recur with option data.
- **Sequential and strategic trade:** they explain option spreads and impact as compensation for adverse selection.
- **Multiple securities and prices:** cointegration models suit prices linked by arbitrage, such as an underlying and the price implied by its options.
- **Trading costs and execution:** the implementation shortfall gives backtests a consistent way to charge for execution.
