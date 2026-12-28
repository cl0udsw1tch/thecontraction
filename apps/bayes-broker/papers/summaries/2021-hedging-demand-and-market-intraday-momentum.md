---
title: Hedging Demand and Market Intraday Momentum
year: 2021
basis: paper
---

Does a market's return over most of the trading day predict its last 30 minutes, and why? Baltussen, Da, Lammers and Martens study more than 60 futures on equity indices, bonds, commodities and currencies from 1974 to 2020. In all four asset classes, the return from the previous close to 30 minutes before today's close positively predicts the final half hour. They attribute much of it to hedging by short-gamma traders, chiefly option market makers and leveraged ETFs, whose trades follow the move and later partly reverse.

## Setting

Days run close to close within each market's main hours. Write $P_{c,t}$ for day $t$'s close, $P_{o+30,t}$ for the price 30 minutes after the open and $P_{c-30,t}$ for the price 30 minutes before the close. Then

$$
r_{ONFH,t} = \frac{P_{o+30,t}}{P_{c,t-1}} - 1, \qquad r_{ROD,t} = \frac{P_{c-30,t}}{P_{c,t-1}} - 1, \qquad r_{LH,t} = \frac{P_{c,t}}{P_{c-30,t}} - 1.
$$

$r_{ONFH}$, the overnight move plus the first half hour, is the predictor of Gao et al. (2018). $r_{ROD}$ is the rest-of-day return and $r_{LH}$ the last half hour. The sample has 17 equity index, 16 bond, 21 commodity and 8 currency futures. Slopes below are in natural units; the paper's tables multiply them by 100.

## Key results

1. **The rest-of-day return predicts the last half hour in every asset class and beats the first half-hour return.**

$$
\begin{aligned}
r_{LH,t} &= \alpha + \beta_{ROD}\, r_{ROD,t} + \varepsilon_t, \\
r_{LH,t} &= \alpha + \beta_{ONFH}\, r_{ONFH,t} + \beta_{ROD}\, r_{ROD,t} + \varepsilon_t.
\end{aligned}
$$

For pooled equity index futures, $\beta_{ROD} \approx 0.042$ ($t = 7.29$), with adjusted and out-of-sample $R^2$ of 2.45% and 2.88%. $r_{ONFH}$ alone gives 1.49% and a negative out-of-sample $R^2$. With both predictors included, $r_{ONFH}$ turns insignificant in equities, bonds and commodities, while $r_{ROD}$ stays significant. Currencies are the exception.

2. **A sign-based timing rule earns high gross Sharpe ratios.**

$$
\eta(r) = \begin{cases} r_{LH}, & r > 0, \\ -r_{LH}, & \text{otherwise.} \end{cases}
$$

With $r = r_{ROD}$ and contracts equally weighted, annualized Sharpe ratios before costs are 1.73 for equities, 1.62 for bonds, 1.42 for commodities and 0.87 for currencies. Always holding the last half hour gives 0.11, 0.34, −0.19 and 0.43.

3. **Momentum appears only when option market makers are net short gamma.** Assume dealers are long every listed S&P 500 call and short every put. Each option has gamma $\Gamma$ and open interest $OI$, the index level is $P_t$ and its market value $MV_t$, and sums run over strikes $s$ and maturities $m$:

$$
\text{NGE}_t = \frac{1}{MV_t}\left[\sum_{s,m}\Gamma^{C}_{s,m,t}\,OI^{C}_{s,m,t}\cdot 100\cdot P_t \;-\; \sum_{s,m}\Gamma^{P}_{s,m,t}\,OI^{P}_{s,m,t}\cdot 100\cdot P_t\right]
$$

From 1996 to 2020, the slope of $r_{LH,t}$ on $r_{ROD,t}$ is about 0.066 ($t = 4.78$) when $\text{NGE}_{t-1} < 0$. When $\text{NGE}_{t-1} \ge 0$, it is about 0.008 ($t = 1.03$). An interaction with continuous NGE is significantly negative, so momentum strengthens as dealer short gamma deepens.

4. **Leveraged-ETF rebalancing demand scales the effect.**

$$
r_{LH,t} = \alpha + \beta_1 r_{ROD,t} + \beta_2\,\text{Indexing}^{LETF}_t\, r_{ROD,t} + \beta_3\,\text{Indexing}^{LETF}_t + \varepsilon_t
$$

$\text{Indexing}^{LETF}_t$ is the total leveraged-ETF net asset value on a market, each fund weighted by $x^2 - x$ for its leverage $x$, as a share of market size. Over 2006–2020, $\beta_2$ is positive for equity index futures ($t = 2.20$) and bond futures ($t = 1.96$). Markets with a larger LETF share also show stronger momentum.

5. **The move reverses and stops at the cash close, as price pressure would.**

$$
r^{c,t+k}_{c,t} = a + b_k\, r_{LH,t} + e_t, \qquad k = 1,2,3
$$

$r^{c,t+k}_{c,t}$ is the return from today's close to the close $k$ days later. By three days, $b_k$ is negative in all four asset classes, and significant except in currencies. In equities $b_2 \approx -0.29$ ($t = -3.16$), so about 29% of the last half-hour move reverses within two days. For the S&P 500, $r_{ROD}$ predicts the last half hour of the cash index but not the futures' return after 16:00, despite active futures trading until 16:15, which argues against late-informed trading.

## Why it holds

When the price moves by $\Delta P$, a dealer with share gamma $\Gamma$ sees its delta change by $\Gamma\,\Delta P$. Restoring neutrality means trading $-\Gamma\,\Delta P$ shares, which is in the direction of the move when $\Gamma < 0$.

Leveraged ETFs behave the same way. A fund with leverage $x$ and net asset value $NAV_{t-1}$ starts with exposure $x\,NAV_{t-1}$; after an underlying return $r_t$ it holds $x\,NAV_{t-1}(1+r_t)$ but needs $x\,NAV_{t-1}(1+x r_t)$, so it must trade

$$
NAV_{t-1}\,(x^2 - x)\, r_t .
$$

This is the Cheng and Madhavan (2010) formula the paper uses. Since $x^2 - x > 0$ for $x = -2, -1, 2, 3$, bull and bear funds alike buy after rises and sell after falls.

The authors argue hedging concentrates near the close because hedging under costs is partial, liquidity peaks then, dealers cut delta before the overnight period, and leveraged ETFs and variance swaps reference closing prices.

## In practice

- **Gamma positioning as a state variable.** NGE turns index option open interest into a forecast of the direction of end-of-day hedging flows, with no significant momentum when NGE is positive. The proxy is crude, using listed options only and assumed dealer signs, which the authors say may be why it is positive on most days.
- **Hedging an options book.** On large-move, short-gamma days, delta hedges placed in the last half hour likely trade alongside dealer flows and pay temporary price pressure. The authors suggest providing liquidity ahead of hedging flows, but do not test it.
- **Caveats.** Results are gross of costs, although the authors say the S&P 500 futures version stays profitable at a one-tick cost. The gamma tests cover only the S&P 500.
