---
title: Hawkes Processes in Finance
year: 2015
basis: paper
---

Market events arrive in bursts, many apparently triggered by earlier events rather than news. This review asks what Hawkes processes, whose event rate jumps linearly after every past event, can do with such data. Bacry, Mastromatteo and Muzy first collect the theory: stability, closed-form moments, a branching picture of causality, limit theorems and estimation. They then survey applications to trade arrivals, mid-price changes, impact, execution, order books and contagion. Two findings recur. Fitted kernels decay as power laws rather than exponentially, and markets sit close to the critical point where each event triggers on average about one other.

## Setting

$N_t = (N^1_t, \dots, N^D_t)$ counts events of $D$ types, with intensities

$$
\lambda^i_t = \mu^i + \sum_{j=1}^{D} \int_{-\infty}^{t} \phi^{ij}(t-s)\, dN^j_s .
$$

$\mu^i \ge 0$ is the exogenous rate, and each kernel $\phi^{ij}$ is nonnegative, causal and integrable. $\|\Phi\|$ is the matrix of integrals $\int_0^\infty \phi^{ij}(t)\,dt$, transforms are $\hat f(z) = \int f(t)\,e^{zt}\,dt$, and $\Psi = \Phi + \Phi * \Phi + \cdots$ satisfies $\hat\Psi(z) = (I - \hat\Phi(z))^{-1} - I$. $\Lambda$ is the vector of mean intensities and $\Sigma = \operatorname{diag}(\Lambda)$. The standard kernels are the exponential $\alpha\beta e^{-\beta t}$, with integral $\alpha$, and the power law $\alpha\beta(1+\beta t)^{-1-\gamma}$, with integral $\alpha/\gamma$.

## Key results

1. **If the spectral radius of $\|\Phi\|$ is below one, the process is stationary and its first two moments follow from the kernel.**

   $$
   \Lambda = (I - \|\Phi\|)^{-1}\mu, \qquad \hat c(z) = \big(I + \hat\Psi(-z)\big)\,\Sigma\,\big(I + \hat\Psi(z)\big)^{\top}
   $$

   $c(t)$ is the covariance density of event counts at lag $t$. In one dimension, with branching ratio $n = \|\phi\|$, $\Lambda = \mu/(1-n)$: only a fraction $1-n$ of events is exogenous.

2. **Conversely, mean rates and conditional intensities determine the kernel uniquely, through a Wiener–Hopf equation.**

   $$
   g^{ij}(t) = \frac{\mathbb{E}\big[dN^i_t \,\big|\, dN^j_0 = 1\big]}{dt} - \Lambda^i, \qquad g(t) = \Phi(t) + (\Phi * g)(t), \quad t > 0
   $$

   $\Phi$ is the only causal, integrable solution. This yields a non-parametric estimator: estimate $\Lambda$ and $g$, discretize the equation on quadrature points, solve for $\Phi$, then recover $\mu$ from result 1. The authors prefer it to expectation–maximization when kernels decay slowly or go negative.

3. **Each event spawns a cluster of descendants, so kernel integrals are mean offspring counts that split activity by cause.** Immigrants arrive as Poisson processes at rates $\mu^i$, and a type-$j$ event at time $s$ begets type-$i$ children at rate $\phi^{ij}(t-s)$. Then

   $$
   \frac{\mathbb{E}[dN^{i\leftarrow 0}_t]}{dt} = \mu^i, \qquad \frac{\mathbb{E}[dN^{i\leftarrow j}_t]}{dt} = \|\phi^{ij}\|\,\Lambda^j, \qquad \frac{\mathbb{E}[dN^{i\leftarrow j*}_t]}{dt} = \hat\psi^{ij}(0)\,\mu^j
   $$

   These count type-$i$ events that are exogenous, that have a type-$j$ parent, and whose oldest ancestor is type $j$. As in a Galton–Watson tree, $\|\Phi\| < 1$, $= 1$ and $> 1$ are the subcritical, critical and explosive regimes. A critical one-dimensional process without immigrants is trivial if $\int t\,\phi(t)\,dt < \infty$, but non-trivial if the kernel decays as $t^{-1-\gamma}$ with $0 < \gamma < 1/2$.

4. **Exponential kernels make the intensity Markov, which makes simulation and likelihood cheap.** For $\phi(t) = \alpha\beta e^{-\beta t}$,

   $$
   d\lambda_t = \beta(\mu - \lambda_t)\,dt + \alpha\beta\,dN_t, \qquad \log L = -\sum_{i=1}^{D}\int_0^T \lambda^i_t\,dt + \sum_{m=1}^{M}\log \lambda^{k_m}_{t_m}
   $$

   Event $m$ occurs at $t_m$ with type $k_m$; the review prints the first equation with $\mu = 0$. A general kernel costs $O(M^2 D)$ per likelihood evaluation and an exponential one $O(MD)$. A sum of exponentials stays Markov with one extra state per term, which is why it is the usual parametric choice.

5. **At long horizons a stationary Hawkes process diffuses, with its variance amplified by branching.** If $\int t^{1/2}\phi^{ij}(t)\,dt < \infty$,

   $$
   \sqrt{T}\left(\frac{N_{uT}}{T} - u\Lambda\right) \;\longrightarrow\; (I - \|\Phi\|)^{-1}\,\Sigma^{1/2} W_u
   $$

   with $W$ a standard Brownian motion. In the price model $P_t = N^1_t - N^2_t$, up and down jumps excite themselves with integral $\alpha^{(s)}$ and each other with $\alpha^{(c)}$, and each occurs at rate $\Lambda_0$. The long-run price variance per unit time is then $2\Lambda_0/(1 - \alpha^{(s)} + \alpha^{(c)})^2$, against $2\Lambda_0$ at the finest scales. Cross-excitation, which is mean reversion, makes realized variance fall as sampling coarsens, reproducing the Euro-Bund signature plot. Near criticality other limits appear: an integrated CIR process (Jaisson–Rosenbaum), or long memory with apparent Hurst exponent $1/2 + \gamma$.

6. **Fitted kernels are power laws near criticality, which biases exponential fits.** Bund trades, EuroStoxx trades and E-mini mid-price changes all give $\alpha\beta(1+\beta t)^{-1-\gamma}$ with $\gamma \approx 0$, and the Bund and E-mini fits sit near $\|\Phi\| = 1$. Result 1 at $z = 0$, with $\mathbb{V}[N_T] \approx T\,\hat c(0) = T\Lambda/(1-n)^2$, gives a model-free check:

   $$
   n \approx 1 - \left(\frac{\mathbb{E}[N_T]}{\mathbb{V}[N_T]}\right)^{1/2}
   $$

   The printed formula has the ratio inverted; a Poisson process gives $n = 0$. Exponential fits suggested E-mini reflexivity rose over 1998–2010. Power-law fits found it stable near one, with only the short-time cutoff shrinking.

## Why it holds

Everything follows from linearity. Taking expectations of the intensity gives $\Lambda = \mu + \|\Phi\|\Lambda$. With the martingale $Y_t = N_t - \int_0^t \lambda_s\,ds$, the intensity becomes a linear filter of innovations, $\lambda_t = \mu + \int_0^t \Psi(t-s)\mu\,ds + \int_0^t \Psi(t-s)\,dY_s$. This gives the covariance, limit theorems and the forecast $\mathbb{E}[\lambda_t \mid \mathcal{F}_s]$, which keeps only the $dY$ integral up to $s$.

## In practice

- **Kernel shape:** fit power laws, approximated by sums of exponentials to keep the Markov recursion. Let $\mu$ vary through the day, since constant-$\mu$ fits fail over a whole day.
- **Impact:** in a joint model of trades and price moves, a market order's direct effect on the price lasts under about 0.1 s. Persistent impact comes from order flow exciting itself. A level-I order-book fit is mostly self-exciting, except price changes, which mainly trigger opposite moves.
- **Signals:** counts of underlying trades or mid-price changes proxy short-term variance, and the intensity forecast is a linear filter of innovations, much like a Kalman update. Near-criticality means bursts can occur without news.
- **Caveats:** this is a 2015 survey of mostly futures and equity data, and the variance-to-mean estimator only works in one dimension.
