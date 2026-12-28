---
title: Stochastic Volatility: Likelihood Inference and Comparison with ARCH Models
year: 1998
basis: paper
---

The stochastic volatility (SV) likelihood is an $n$-dimensional integral over latent log-volatilities. How can it be estimated exactly and efficiently, and does SV fit better than GARCH? The authors approximate the log of a squared normal shock by a seven-component normal mixture. Given the mixture components, the model is Gaussian, so a Kalman simulation smoother draws all volatilities at once, and importance reweighting then removes the approximation error. With a particle filter for likelihoods and diagnostics, they find on four daily exchange rates that SV beats Gaussian GARCH and roughly ties Student-t GARCH.

## Setting

The return $y_t$ is 100 times the change in the log exchange rate, demeaned, and follows

$$
y_t = \beta e^{h_t/2}\epsilon_t, \qquad h_{t+1} = \mu + \phi(h_t - \mu) + \sigma_\eta\eta_t, \qquad h_1 \sim N\!\Big(\mu, \frac{\sigma_\eta^2}{1-\phi^2}\Big).
$$

$h_t$ is the log-volatility, and $\epsilon_t, \eta_t$ are independent standard normal shocks. $|\phi| < 1$ is the persistence, $\sigma_\eta$ the volatility of log-volatility, and $\beta = e^{\mu/2}$ the modal volatility. $\beta$ is fixed at one in estimation, leaving $\mu$ free. The parameters are $\theta = (\phi, \sigma_\eta^2, \mu)$, and $h = (h_1, \dots, h_n)$. Priors are inverse gamma for $\sigma_\eta^2$ and a Beta stretched to $(-1,1)$ for $\phi$. Taking logs of squares gives

$$
\log y_t^2 = h_t + \log\epsilon_t^2, \qquad \mathrm{E}[\log\epsilon_t^2] = -1.2704, \qquad \operatorname{Var}[\log\epsilon_t^2] = 4.93 .
$$

A Kalman filter that treats $\log\epsilon_t^2$ as normal gives a quasi-likelihood estimator. It is consistent but poor in small samples, because $\log\chi^2_1$ has a long left tail. The main data are 946 daily Sterling–dollar returns (1981–85).

## Key results

1. **Updating one log-volatility at a time mixes very slowly.**

   $$
   h_t \mid h_{\setminus t}, \theta \;\sim\; N(h_t^*, \omega^2), \qquad h_t^* = \mu + \frac{\phi\{(h_{t-1}-\mu) + (h_{t+1}-\mu)\}}{1+\phi^2}, \qquad \omega^2 = \frac{\sigma_\eta^2}{1+\phi^2}.
   $$

   This is the prior part of the full conditional, where $h_{\setminus t}$ means all log-volatilities except $h_t$. Replacing $e^{-h_t}$ in the likelihood by its tangent at $h_t^*$ bounds the target from above. That gives a Gaussian accept/reject proposal, typically accepted over 99.5% of the time. But neighbouring $h_t$ are highly correlated. Over 1,000,000 Sterling sweeps, the inefficiency factors (MCMC variance relative to independent draws) were 164 for $\phi$ and 387 for $\sigma_\eta$.

2. **A fixed seven-component normal mixture matches $\log\chi^2_1$ almost exactly, so the model is Gaussian given the component indicators.**

   $$
   \begin{aligned}
   y_t^* &= \log(y_t^2 + c) = h_t + z_t, \qquad z_t \mid s_t = i \;\sim\; N(m_i - 1.2704,\; v_i^2), \qquad \Pr(s_t = i) = q_i,\\
   \Pr(s_t = i \mid y_t^*, h_t) &\propto q_i\, f_N\big(y_t^* \mid h_t + m_i - 1.2704,\; v_i^2\big).
   \end{aligned}
   $$

   Here $s_t \in \{1, \dots, 7\}$ is the component indicator, $f_N(\cdot \mid a, b)$ is the normal density with mean $a$ and variance $b$, and $c = 0.001$ guards against near-zero returns. The paper tabulates the constants $q_i, m_i, v_i^2$, which were fitted once by moment matching. Given $s$, the simulation smoother draws all of $h$ in one block, and each $s_t$ is then drawn from the second line.

3. **Integrating the states out with the Kalman filter before sampling the parameters cuts inefficiency by an order of magnitude.**

   $$
   \pi(\phi, \sigma_\eta^2 \mid y^*, s) \;\propto\; \pi(\phi)\,\pi(\sigma_\eta^2)\, f(y^* \mid s, \phi, \sigma_\eta^2), \qquad \log f(y^* \mid s, \theta) = \text{const} - \frac{1}{2}\sum_{t=1}^{n}\Big(\log F_t + \frac{e_t^2}{F_t}\Big).
   $$

   Here $e_t$ and $F_t$ are the filter's one-step prediction errors and their variances, and an augmented filter also integrates out $\mu$. The sampler draws $(\phi, \sigma_\eta^2)$ by Metropolis–Hastings, then $(h, \mu)$ by simulation smoothing, then $s$. Sterling inefficiencies fall to 9.9 for $\phi$ and 16.2 for $\sigma_\eta$, against 29.8 and 155 for the mixture sampler without integration.

4. **Reweighting the draws recovers the exact posterior.**

   $$
   \begin{aligned}
   w(\theta, h) &= \text{const} + \sum_{t=1}^{n}\Big[\log f_N\big(y_t \mid 0, e^{h_t}\big) - \log\sum_{i=1}^{7} q_i\, f_N\big(y_t^* \mid h_t + m_i - 1.2704,\; v_i^2\big)\Big],\\
   \mathrm{E}[g(\theta) \mid y] &\approx \sum_{j} c^j g(\theta^j), \qquad c^j = \frac{e^{w(\theta^j, h^j)}}{\sum_k e^{w(\theta^k, h^k)}} .
   \end{aligned}
   $$

   Here $(\theta^j, h^j)$ are the mixture sampler's draws and $g$ is any function of interest. The log-weights are close to normal with a standard deviation of about one, so little efficiency is lost. The reweighted Sterling means ($\phi \approx 0.978$, $\sigma_\eta \approx 0.158$, $\beta \approx 0.649$) match the exact single-move sampler using about 1,500 sweeps. The same trick switches to a new prior without rerunning the sampler.

5. **A particle filter gives filtered volatilities, the likelihood, and diagnostics.**

   $$
   \begin{aligned}
   h_{t+1}^j \mid h_t^j &\sim N\big(\mu + \phi(h_t^j - \mu),\; \sigma_\eta^2\big), \qquad \hat f(y_{t+1} \mid Y_t) = \frac{1}{M}\sum_{j=1}^{M} f\big(y_{t+1} \mid h_{t+1}^j\big),\\
   u_{t+1} &= \frac{1}{M}\sum_{j=1}^{M}\Pr\big(y_{t+1}^2 \le (y_{t+1}^{o})^2 \mid h_{t+1}^j\big), \qquad n_{t+1} = \Phi^{-1}(u_{t+1}).
   \end{aligned}
   $$

   Here $Y_t = (y_1, \dots, y_t)$, the $h_t^j$ are $M$ filtered draws, $y_{t+1}^{o}$ is the observed return and $\Phi$ the standard normal distribution function. Summing $\log\hat f$ over $t$ estimates the log-likelihood. If the model is correct, the $n_t$ tend to IID standard normals, which Ljung–Box and normality tests can check. With $M = 2{,}500$, Sterling fits well except for outliers at unusually small returns. Taking $M$ below 1,000 caused serious biases.

6. **Basic SV beats Gaussian GARCH(1,1) and roughly ties Student-t GARCH.**

   $$
   \begin{aligned}
   LR_y &= 2\big\{\log\hat f(y \mid \mathcal{M}_1, \hat\theta_1) - \log f(y \mid \mathcal{M}_0, \tilde\theta_0)\big\},\\
   \log f(y \mid \mathcal{M}) &= \log f(y \mid \mathcal{M}, \theta^*) + \log f(\theta^* \mid \mathcal{M}) - \log f(\theta^* \mid \mathcal{M}, y).
   \end{aligned}
   $$

   $\mathcal{M}_1$ is SV, using its simulated likelihood $\hat f$ at the posterior mean $\hat\theta_1$, and $\mathcal{M}_0$ is GARCH at its maximum-likelihood estimate $\tilde\theta_0$. The null distribution of $LR_y$ is simulated from each fitted model. The second line is Chib's marginal likelihood identity, evaluated at the posterior mean $\theta^*$, and it yields Bayes factors. For Sterling, $LR_y$ is 19.14 against GARCH, beyond all 99 simulations under GARCH, and $-2.68$ against t-GARCH. Log Bayes factors favour SV over GARCH by 6.5 to 27.9 across the four series, but t-GARCH clearly wins for the yen.

## In practice

- **Log-squared returns are not a Gaussian measurement.** Filtering the underlying's log-variance from $\log y_t^2$ means skewed noise with variance 4.93. Conditioning on the mixture components keeps the Kalman machinery exact.
- **Rescale $c$.** The value 0.001 assumes percentage returns. At 30-second or 1-minute sampling, where many returns are zero, $c$ sets the measurement floor.
- **Estimate noise parameters with the states integrated out.** The prediction-error likelihood in result 3 can also tune the process and measurement noise of the app's random-walk filters.
- **Check any filter with $u_t$ and $n_t$**, including the EKF on premiums. If the outliers cluster on small moves, the tails are wrong.
