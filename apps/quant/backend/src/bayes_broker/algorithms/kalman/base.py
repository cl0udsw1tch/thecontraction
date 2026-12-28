"""What the Kalman filters share: analysis over a contract's history, and trading the
forecast MAP against the premium.

A variant only decides how the posterior reaches each bar: ``_filter`` for analysis,
``_record`` and ``_live_decision`` for trading.

Decision: forecast the premium ``horizon_steps`` ahead. If its MAP (the Gaussian mean)
is above the current premium, buy; if below, close a long, or sell to open when flat.

Portable: stdlib + numpy, Python 3.11.
"""

from __future__ import annotations

from abc import abstractmethod
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import TypeVar
from zoneinfo import ZoneInfo

from bayes_broker.algorithms.analysis import (
    Analysis,
    AnalysisPoint,
    Decision,
    Estimate,
    StateEstimate,
)
from bayes_broker.algorithms.base import Algorithm, AlgorithmContext, Universe
from bayes_broker.algorithms.market import ContractObservation, OptionChain, OptionContract
from bayes_broker.algorithms.orders import ComboOrder, Leg, Trade
from bayes_broker.inference.kalman import Gaussian
from bayes_broker.pricing.manager import create_pricer

from .model import ModelFitter, StateSpaceModel
from .settings import KalmanFilterParameters

KalmanParametersT = TypeVar("KalmanParametersT", bound=KalmanFilterParameters)

_NEW_YORK = ZoneInfo("America/New_York")

# Each variant lists the equations that describe it.
STATE = ("State", r"x_t = F\,x_{t-1} + w_t,\qquad w_t \sim \mathcal{N}(0,\,Q)")
OBSERVATION = (
    "Observation",
    r"z_t = h(x_t,\,\tau_t) + v_t,\qquad v_t \sim \mathcal{N}(0,\,R),\qquad "
    r"x_t = \begin{pmatrix} S_t \\ \sigma_t \end{pmatrix},\quad "
    r"h(x_t,\tau_t) = \begin{pmatrix} S_t \\ \sigma_t \\ "
    r"\mathrm{BSM}(S_t,\,K,\,\tau_t,\,\sigma_t,\,r,\,q) \end{pmatrix}",
)
PRIOR = (
    "Prior",
    r"\hat{x}_0 = x_{t_0},\qquad Q = \widehat{\mathrm{Cov}}\!\left[\Delta x\right]_"
    r"{\text{prior window}},\qquad P_0 = \lambda\,Q",
)
PREDICT = (
    "Predict",
    r"\hat{x}_{t\mid t-1} = F\,\hat{x}_{t-1},\qquad "
    r"P_{t\mid t-1} = F\,P_{t-1}\,F^{\top} + Q",
)
UPDATE = (
    "Update",
    r"K_t = P_{t\mid t-1} H_t^{\top}\left(H_t P_{t\mid t-1} H_t^{\top} + R\right)^{-1},"
    r"\qquad \hat{x}_t = \hat{x}_{t\mid t-1}"
    r" + K_t\left(z_t - h(\hat{x}_{t\mid t-1})\right)",
)
LINEARIZATION = (
    "Linearization",
    r"H_t = \frac{\partial h}{\partial x}\bigg|_{\hat{x}_{t\mid t-1}} = "
    r"\begin{pmatrix} 1 & 0 \\ 0 & 1 \\ \Delta_t & \mathcal{V}_t \end{pmatrix}",
)
FORECAST = (
    "Forecast (MAP)",
    r"\hat{V}_{t+k} = h_V\!\left(F^{k}\hat{x}_t,\;\tau_t - k\,\delta\right),\qquad "
    r"\sigma^2_{t+k} = J_V\,P_{t+k\mid t}\,J_V^{\top}",
)
DECISION = (
    "Decision",
    r"\text{buy if } \hat{V}_{t+h} > V_t + \theta\,\sigma_{t+h},\qquad "
    r"\text{sell if } \hat{V}_{t+h} < V_t - \theta\,\sigma_{t+h}",
)


@dataclass(frozen=True)
class Filtered:
    """The posterior at one bar, and the model that produced it."""

    model: StateSpaceModel
    posterior: Gaussian


@dataclass(frozen=True)
class FilterRun:
    """How a variant filtered a series up to the current tick."""

    prior_window: Sequence[ContractObservation]  # What the prior was fitted on.
    states: Mapping[int, Filtered]  # Series index -> posterior, for the filtered bars.
    notes: tuple[str, ...]


class KalmanAlgorithm(Algorithm[KalmanParametersT]):
    """Base for the Kalman filters on one option contract's premium."""

    def __init__(self, parameters: KalmanParametersT) -> None:
        super().__init__(parameters)
        self._contract = OptionContract.from_symbol(parameters.instrument.contract)
        self._fitter = ModelFitter(
            parameters, self._contract, create_pricer(parameters.pricing.model)
        )
        self._bars = 0
        self._flat_at_step = True
        self._decision_time: datetime | None = None
        self._decision: Decision = "hold"

    # ------------------------------------------------------------------ analysis

    @property
    def contract(self) -> OptionContract:
        return self._contract

    @property
    def data_source(self) -> str:
        return self.parameters.data.source

    def history_start(self, start: date) -> date:
        prior = self.parameters.prior
        earliest = start if prior.start is None else min(start, prior.start)
        # Room for a lookback prior before the first tick (bars are trading days).
        return earliest - timedelta(days=prior.lookback_bars * 7 // 5 + 7)

    def analyze(self, observations: Sequence[ContractObservation], current: datetime) -> Analysis:
        series = sorted(observations, key=lambda o: o.time)
        if not series:
            raise ValueError("no observations to analyse")
        current_index = (
            max(i for i, o in enumerate(series) if o.time <= current)
            if any(o.time <= current for o in series)
            else 0
        )
        run = self._filter(series, current_index)
        final = run.states.get(current_index)
        if final is None:
            raise ValueError("the current tick must be after the prior window")

        points: list[AnalysisPoint] = []
        for index, observation in enumerate(series):
            filtered = run.states.get(index)
            posterior: Estimate | None = None
            ahead: Estimate | None = None
            signal: Decision | None = None
            if filtered is not None:
                posterior = filtered.model.premium_estimate(filtered.posterior, observation.time)
                ahead = self._forecast(filtered, observation.time)
                if self._preconditions_hold(observation.time, index):
                    signal = self._decide(observation.mid, ahead)
            points.append(
                AnalysisPoint(
                    time=observation.time,
                    price=observation.mid,
                    bid=observation.bid,
                    ask=observation.ask,
                    posterior=posterior,
                    forecast=ahead,
                    signal=signal,
                )
            )

        now = series[current_index]
        model = final.model
        path = model.forecast(final.posterior, now.time, self.parameters.forecast.horizon_steps)
        target = path[-1].estimate
        state_estimates = [
            StateEstimate(
                name, Estimate(float(final.posterior.mean[i]), float(final.posterior.std[i]))
            )
            for i, name in enumerate(model.variables)
            if name != "trend"
        ]
        if "premium" not in model.variables:
            state_estimates.append(
                StateEstimate("premium", model.premium_estimate(final.posterior, now.time))
            )
        return Analysis(
            points=tuple(points),
            prior_start=run.prior_window[0].time,
            prior_end=run.prior_window[-1].time,
            current=now.time,
            current_price=now.mid,
            forecast=tuple(path),
            map_estimate=target.mean,
            decision=self._decide(now.mid, target),
            state=tuple(state_estimates),
            variables=model.variables,
            notes=run.notes,
        )

    @abstractmethod
    def _filter(self, series: Sequence[ContractObservation], current_index: int) -> FilterRun:
        """Filter the time-ordered ``series`` through ``series[current_index]``."""

    # ------------------------------------------------------------------- trading

    def universe(self) -> Universe:
        # Wide enough that the fixed contract is always in the chain the engine streams.
        return Universe(self._contract.underlying, 0, 730, strikes_each_side=1000)

    def observe(self, context: AlgorithmContext, chain: OptionChain) -> None:
        self._flat_at_step = not context.open_trades()
        self._bars += 1
        quote = chain.quote(self._contract)
        if quote is None:
            return
        self._record(
            context,
            ContractObservation(
                time=context.now,
                bid=quote.bid,
                ask=quote.ask,
                underlying_price=chain.underlying_price,
                implied_volatility=quote.implied_volatility,
                greeks=quote.greeks,
            ),
        )

    def should_exit(self, context: AlgorithmContext, chain: OptionChain, trade: Trade) -> bool:
        decision = self._decision_now(context)
        is_long = trade.order.legs[0].ratio > 0
        return (is_long and decision == "sell") or (not is_long and decision == "buy")

    def should_enter(self, context: AlgorithmContext, chain: OptionChain) -> bool:
        # "Sell" closes a long; only a step that started flat may open a position, so a
        # sell signal never closes a long and writes the contract in the same step.
        decision = self._decision_now(context)
        if not self._flat_at_step or decision == "hold":
            return False
        return decision == "buy" or self.parameters.decision.allow_sell_to_open

    def build_entry(self, context: AlgorithmContext, chain: OptionChain) -> ComboOrder | None:
        ratio = 1 if self._decision_now(context) == "buy" else -1
        return ComboOrder((Leg(self._contract, ratio),), self.parameters.instrument.quantity)

    @abstractmethod
    def _record(self, context: AlgorithmContext, observation: ContractObservation) -> None:
        """Take in this bar's quote for the contract, before any decision."""

    @abstractmethod
    def _live_decision(self, now: datetime) -> Decision:
        """The decision at ``now`` from the bars recorded so far."""

    def _decision_now(self, context: AlgorithmContext) -> Decision:
        if self._decision_time != context.now:
            self._decision_time = context.now
            self._decision = self._live_decision(context.now)
        return self._decision

    # ------------------------------------------------------------------ internals

    def _forecast(self, filtered: Filtered, when: datetime) -> Estimate:
        """The premium ``horizon_steps`` after ``when``, from that bar's posterior."""
        steps = self.parameters.forecast.horizon_steps
        return filtered.model.forecast(filtered.posterior, when, steps)[-1].estimate

    def _decide(self, price: float, forecast: Estimate) -> Decision:
        margin = self.parameters.decision.threshold_sigmas * forecast.std
        if forecast.mean > price + margin:
            return "buy"
        if forecast.mean < price - margin:
            return "sell"
        return "hold"

    def _preconditions_hold(self, when: datetime, index: int | None) -> bool:
        schedule = self.parameters.schedule
        local = when.astimezone(_NEW_YORK) if when.tzinfo else when
        day = local.date()
        if schedule.start is not None and day < schedule.start:
            return False
        if schedule.end is not None and day > schedule.end:
            return False
        if local.weekday() not in schedule.weekdays:
            return False
        start, end = schedule.session_start, schedule.session_end
        if start is not None and end is not None and not start <= local.time() <= end:
            return False
        if (self._contract.expiry - day).days < schedule.min_days_to_expiry:
            return False
        bar = self._bars if index is None else index + 1
        return bar % schedule.every_n_bars == 0
