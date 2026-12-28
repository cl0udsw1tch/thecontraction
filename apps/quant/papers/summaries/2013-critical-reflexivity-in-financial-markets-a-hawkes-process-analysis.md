---
title: Critical Reflexivity in Financial Markets: A Hawkes Process Analysis
year: 2013
basis: paper
---

How much market activity does the market generate by itself, rather than in response to news, and has high-frequency trading made this self-excitation stronger? Modelling every mid-price change of the E-mini S&P 500 future from 1998 to 2011 as a Hawkes process, the authors find that the triggering kernel decays as a power law and integrates to one. The market sits at the critical point and has stayed there throughout. What has changed is the shortest time scale on which events trigger one another, which has fallen steadily, and the authors show that this can explain an earlier finding that reflexivity was rising.

## Setting

Let $N(t)$ count mid-price changes. A Hawkes process has conditional intensity

$$
\lambda(t) = \mu + \int_{-\infty}^{t} \phi(t-s)\,dN(s),
$$

where $\mu$ is the base rate of exogenous events and the kernel $\phi(\tau) \ge 0$ is the extra rate caused by an event $\tau$ seconds earlier. The branching ratio $n = \int_0^\infty \phi(\tau)\,d\tau$ is the mean number of events that one event directly triggers. Write $\Lambda$ for the mean intensity, $\nu(\tau)$ for the autocovariance of the event rate at lag $\tau$, and hats for Fourier transforms. Instead of the single-time-scale exponential kernel used in the earlier study by Filimonov and Sornette, the paper uses a power law with a short-time cutoff $\tau_0$:

$$
\phi(\tau) = \Theta(\tau-\tau_0)\,\frac{\varphi_0\,\tau_0^{\epsilon}}{\tau^{1+\epsilon}}, \qquad n = \frac{\varphi_0}{\epsilon}, \qquad \epsilon > 0,
$$

where $\Theta$ is the Heaviside step. The parameters $(\mu, n, \epsilon, \tau_0)$ are fitted by maximum likelihood on non-overlapping two-month windows of regular-hours data. Events are weighted by the inverse of the average intraday activity profile, so that the daily U-shape is not mistaken for self-excitation.

## Key results

1. **The process is stationary only if $n<1$, and then a fraction $1-n$ of events is exogenous.**

   $$
   \Lambda = \mu + n\Lambda \quad\Longrightarrow\quad \Lambda = \frac{\mu}{1-n}
   $$

   This follows from taking expectations of the intensity. For $n>1$ the intensity blows up in finite time. Since $\mu/\Lambda = 1-n$, the branching ratio is the natural measure of reflexivity.

2. **Long memory in the event rate forces criticality.**

   $$
   \hat\nu(\omega) = \frac{\Lambda}{\left|1-\hat\phi(\omega)\right|^{2}}, \qquad \int_{-\infty}^{\infty}\nu(\tau)\,d\tau = \frac{\Lambda}{(1-n)^{2}}
   $$

   When $n<1$ the autocovariance is integrable. A stationary process with a finite mean rate and a non-integrable autocovariance must therefore have $n=1$, and then $\Lambda$ stays finite only if $\mu = 0$. Brémaud and Massoulié proved that such a critical process exists, and the data look like it.

3. **For a critical power-law kernel, the memory exponents are fixed by $\epsilon$.** If $n = 1$ and $\nu(\tau)\propto\tau^{-\alpha}$, then

   $$
   \alpha = 1 - 2\epsilon, \qquad H = \tfrac12 + \epsilon, \qquad 0 < \epsilon < \tfrac12,
   $$

   where $H$ is the Hurst exponent of the event count, measured by detrended fluctuation analysis (DFA). Counter-intuitively, a faster-decaying kernel gives stronger long memory. If instead $n = 1-\delta$ with small $\delta$, the power-law autocovariance holds only up to a time $\tau^*\sim\delta^{-1/\epsilon}$.

4. **Empirically, $n\approx 1$ throughout 1998–2011, and the kernel has two power-law regimes.**

   $$
   \phi(\tau) \sim \begin{cases} \tau^{-1.15}, & \tau \lesssim 10^{3}\ \text{s} \\ \tau^{-1.45}, & 10^{3}\ \text{s} \lesssim \tau \lesssim 10^{6}\ \text{s} \end{cases}
   $$

   The two-month fits show $n$ fluctuating around 1 with no trend and $\epsilon$ near 0.15, while $\tau_0$ falls exponentially, roughly in step with Moore's law. A non-parametric kernel estimate agrees, and the time-changed residuals are close to unit-rate Poisson. DFA gives $H\approx0.63$ below about $10^3$ s and $H\approx0.95$ above. That implies $\epsilon\approx0.45$ at long lags and $\alpha\approx0.1$, close to the known slow decay of volatility correlations.

5. **An exponential kernel fitted on short windows misses much of the kernel, and misses more when $\tau_0$ is large.** The part of the branching ratio contributed by lags up to $W$ is

   $$
   \int_0^{W}\phi(\tau)\,d\tau = n\left[1 - \left(\frac{\tau_0}{W}\right)^{\epsilon}\right]
   $$

   Simulating critical processes ($\epsilon = 0.15$, $n = 1$, $\tau_0$ from the fits) and refitting each with an exponential kernel on a 30-minute window, as Filimonov and Sornette did, gives a subcritical $n$ that rises over the years, reproducing their finding. Only short-term reflexivity has grown: a shrinking $\tau_0$ moves more of the kernel inside the window.

## Why it holds

Result 3 comes from the spectral relation. When $n=1$, the kernel's transform near zero frequency is $\hat\phi(\omega) \approx 1 - A(\tau_0\omega)^{\epsilon}$ for a complex constant $A$, so $\hat\nu(\omega) \approx \Lambda|A|^{-2}(\tau_0\omega)^{-2\epsilon}$. An autocovariance decaying as $\tau^{-\alpha}$ with $0<\alpha<1$ has a transform that behaves like $\omega^{\alpha-1}$, and matching exponents gives $\alpha = 1-2\epsilon$. The variance of the event count over a window of length $L$ then grows like $L^{2-\alpha} = L^{1+2\epsilon}$, so the DFA fluctuation scales as $L^{1/2+\epsilon}$.

## In practice

- A fitted branching ratio means little without its kernel family and window length. Exponential kernels on short windows measure only short-lag reflexivity.
- Counts of mid-price changes proxy volatility, and the critical power-law kernel compactly models their persistence across time scales. Approximated by a sum of exponentials, as in the paper's fit, the intensity is a fixed set of state variables that decay between events and jump at each one, so it updates recursively inside a state-space model. A single-time-scale model will understate how long bursts persist when forecasting variance over an option's life.
- Near-criticality means large bursts can arise without news. For execution, a power-law kernel keeps the event rate elevated after a burst far longer than an exponential one would.
