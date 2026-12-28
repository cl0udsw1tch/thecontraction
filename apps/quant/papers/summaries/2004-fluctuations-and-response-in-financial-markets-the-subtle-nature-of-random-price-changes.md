---
title: Fluctuations and Response in Financial Markets: The Subtle Nature of 'Random' Price Changes
year: 2004
basis: paper
---

On liquid stocks, mid-prices follow a near-perfect random walk even trade by trade, yet the signs of market orders stay correlated over thousands of trades. Bouchaud, Gefen, Potters and Wyart reconcile the two with a linear "propagator" model. In it, each trade's impact decays as a power law whose exponent exactly cancels the persistence of order flow. The random walk then reflects a critical balance between liquidity takers, who split orders and create persistence, and liquidity providers, who make prices revert. Unpredictable news is not needed to explain it.

## Setting

The data are trades and best quotes for liquid Paris Bourse stocks in 2001–2002, mainly France Telecom, with about 10,000 trades a day. Time $n$ counts trades. The price $p_n$ is the detrended mid-quote just before trade $n$. The sign $\varepsilon_n$ is $+1$ if trade $n$ executed above that mid-quote (buyer-initiated) and $-1$ if below, and $V_n$ is its volume. The paper measures

$$
\mathcal{D}(\ell) = \langle (p_{n+\ell} - p_n)^2 \rangle, \qquad \mathcal{R}(\ell) = \langle (p_{n+\ell} - p_n)\,\varepsilon_n \rangle, \qquad \mathcal{C}_0(\ell) = \langle \varepsilon_{n+\ell}\varepsilon_n \rangle - \langle \varepsilon_n \rangle^2
$$

These are the price diffusion, the average response to a trade, and the sign autocorrelation. The volume-weighted versions $\mathcal{C}_1(\ell) = \langle \varepsilon_{n+\ell}\, \varepsilon_n \ln V_n \rangle$ and $\mathcal{C}_2(\ell) = \langle \varepsilon_{n+\ell} \ln V_{n+\ell}\, \varepsilon_n \ln V_n \rangle$ are empirically close to $\langle \ln V \rangle\, \mathcal{C}_0$ and $\langle \ln V \rangle^2\, \mathcal{C}_0$.

## Key results

1. **Prices diffuse even at the trade scale, and the response to a trade barely depends on the lag.**

$$
\mathcal{D}(\ell) \approx D\,\ell, \qquad \mathcal{R}(\ell, V) \approx \mathcal{R}(\ell)\, f(V), \quad f(V) \propto \ln V
$$

$\mathcal{D}(\ell)/\ell$ is nearly flat from one trade to thousands, and $\sqrt{\mathcal{D}(1)}$ is about one tick (0.01 EUR). $\mathcal{R}(\ell)$ only doubles up to $\ell^* \approx 1000$ trades, then falls back, and impact is roughly logarithmic in volume. Shifted by half a typical spread, the distribution of $(p_{n+\ell}-p_n)\,\varepsilon_n$ is nearly symmetric, so few trades look informed enough to cover their costs.

2. **Trade signs have long memory.**

$$
\mathcal{C}_0(\ell) \simeq \frac{C_0}{\ell^{\gamma}}, \qquad \gamma < 1
$$

For France Telecom $\gamma \approx 1/5$, and for Total about $2/3$. With $\gamma < 1$ the correlations do not sum to a finite total. If impact were permanent, the correlated trades within 1000 lags would amplify both response and diffusion about fiftyfold, contrary to the data.

3. **In the propagator model, diffusion requires a critical decay exponent.** The price sums the decaying impacts of all past trades:

$$
p_n = \sum_{n' < n} G_0(n - n')\, \varepsilon_{n'} \ln V_{n'} + \sum_{n'<n} \eta_{n'}, \qquad G_0(\ell) = \frac{\Gamma_0\, \ell_0^{\beta}}{(\ell_0 + \ell)^{\beta}}
$$

$G_0$ is the bare impact of one trade after $\ell$ trades, and $\eta_n$ is uncorrelated noise from quote moves that no trade caused. For large $\ell$, $\mathcal{D}(\ell) \propto \ell^{2-2\beta-\gamma}$, so $2H = 2 - 2\beta - \gamma$, where $H$ is the Hurst exponent. Diffusion ($H = 1/2$) requires

$$
\beta_c = \frac{1-\gamma}{2}
$$

Faster decay ($\beta > \beta_c$) makes prices mean-revert, and slower decay makes them trend. For France Telecom $\beta_c \approx 2/5$.

4. **At the critical exponent, the leading growth of the response function cancels.**

$$
\mathcal{R}(\ell) \simeq \langle \ln V \rangle \Gamma_0 C_0 \frac{\Gamma(1-\gamma)}{\Gamma(\beta)\Gamma(2-\beta-\gamma)} \left[ \frac{\pi}{\sin \pi\beta} - \frac{\pi}{\sin \pi(1-\beta-\gamma)} \right] \ell^{1-\beta-\gamma}
$$

The bracket vanishes exactly at $\beta = \beta_c$, so $\mathcal{R}$ can stay flat despite correlated order flow. Above $\beta_c$ the bracket turns negative, and $\mathcal{R}$ can go negative even though every trade pushes the price its own way. Evaluating the full sum with $\gamma = 0.24$ and $C_0 = 0.20$ (taken from $\mathcal{C}_1$), $\Gamma_0 = 2.8 \times 10^{-3}$ EUR and $\ell_0 = 20$, the authors reproduce France Telecom's hump-shaped response with $\beta \approx 0.42$, near $\beta_c = 0.38$, while small departures from $\beta_c$ produce visible trends.

5. **Volatility and impact obey a fluctuation–response relation.** For $\ell \gg 1$,

$$
\frac{\mathcal{D}(\ell)}{\ell} = Z \langle \ln V \rangle^2 C_0 \Gamma_0^2 + D_\eta, \qquad \mathcal{R}(\ell) = Z' \langle \ln V \rangle \Gamma_0 C_0
$$

$Z$ and $Z'$ are numerical constants, and $D_\eta$ is the variance of $\eta$. If $\Gamma_0$ and volume vary from day to day while $C_0$ stays fixed, the daily diffusion constant is affine in $\mathcal{R}^2$. The data confirm this.

## Why it holds

The response to a buy has two parts. Later trades are correlated with the buy, so they push the price further its way. This part grows like $\int_0^\ell (\ell-n)^{-\beta} n^{-\gamma}\,dn \propto \ell^{1-\beta-\gamma}$. Earlier trades are also correlated with it, and as their impact fades they pull the price back at the same power of $\ell$. The two prefactors, $\pi/\sin\pi\beta$ and $\pi/\sin\pi(1-\beta-\gamma)$, are equal exactly when $\beta = 1-\beta-\gamma$, which is the diffusion condition. As a mechanism, the authors suggest liquidity providers pull the price toward a moving average $\bar p_t$:

$$
\frac{dp_t}{dt} = -\Omega(p_t - \bar p_t) + \eta_t, \qquad \frac{d\bar p_t}{dt} = \kappa(p_t - \bar p_t)
$$

Here $\Omega$ sets the reversion strength and $1/\kappa$ the averaging window. The result is an exponential propagator that relaxes to $G_\infty = \kappa/(\Omega+\kappa)$, and a mixture of horizons mimics a power law.

## In practice

- **Execution:** impact is transient, so the cost of a split order depends on the kernel $G_0$, not only on its total size. This propagator view underlies later transient-impact execution models.
- **Signal construction:** trade signs are highly predictable but price changes are not, because liquidity providers already offset the persistence. Order-flow momentum alone should not be expected to forecast mid-price moves.
- **Kalman filtering:** the appendix writes signed volume as a linear filter of uncorrelated innovations. A strictly diffusive price is their running sum, so it reacts only to the unpredictable part of order flow. Those innovations are the one-step prediction errors a linear filter, such as a Kalman filter, of order flow produces.
- **Caveats:** the data are intraday only, so whether $G_0$ settles at a permanent level is left open. The analysis rests mainly on one stock, uses an empirical $\ln V$ weighting, and signs trades against the mid-quote. Large-tick stocks showed mild mean reversion.
