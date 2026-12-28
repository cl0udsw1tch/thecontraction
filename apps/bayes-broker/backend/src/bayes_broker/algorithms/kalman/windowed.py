"""Kalman filter with the prior refitted at every tick.

Each tick fits the prior on the window before it, or on an explicit window, and filters
forward from there to the tick. With the default trailing window that is a single
predict-and-update step: the posterior isn't carried from one tick to the next (see
``running`` for the variant that carries it).

Portable: stdlib + numpy, Python 3.11.
"""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime
from typing import ClassVar

from bayes_broker.algorithms.analysis import Decision
from bayes_broker.algorithms.base import AlgorithmContext
from bayes_broker.algorithms.market import ContractObservation

from .base import (
    DECISION,
    FORECAST,
    LINEARIZATION,
    OBSERVATION,
    PREDICT,
    PRIOR,
    STATE,
    UPDATE,
    Filtered,
    FilterRun,
    KalmanAlgorithm,
)
from .settings import KalmanFilterParameters


class KalmanFilter(KalmanAlgorithm[KalmanFilterParameters]):
    key = "kalman_filter"
    name = "Kalman filter"
    description = (
        "Gaussian state-space model of an option's premium, jointly with the underlying "
        "and implied volatility when the data has them. Buys when the forecast MAP is "
        "above the premium, sells when below. The prior is refitted on the window "
        "before each tick."
    )
    parameters_type = KalmanFilterParameters
    equations: ClassVar[tuple[tuple[str, str], ...]] = (
        STATE,
        OBSERVATION,
        PRIOR,
        PREDICT,
        UPDATE,
        LINEARIZATION,
        FORECAST,
        DECISION,
    )

    def __init__(self, parameters: KalmanFilterParameters) -> None:
        super().__init__(parameters)
        self._history: list[ContractObservation] = []

    def _filter(self, series: Sequence[ContractObservation], current_index: int) -> FilterRun:
        window = self._prior_window(series, current_index)
        if len(window) < 3:
            raise ValueError("the prior window needs at least 3 observations")
        model = self._fitter.fit(window)
        prior_end_index = series.index(window[-1])
        states = {prior_end_index: Filtered(model, model.prior)}
        state = model.prior
        for index in range(prior_end_index + 1, current_index + 1):
            state = model.step(state, series[index])
            states[index] = Filtered(model, state)
        return FilterRun(window, states, model.notes)

    def _record(self, context: AlgorithmContext, observation: ContractObservation) -> None:
        self._history.append(observation)
        keep = self.parameters.prior.lookback_bars + 1
        del self._history[:-keep]

    def _live_decision(self, now: datetime) -> Decision:
        ready = len(self._history) > self.parameters.prior.lookback_bars
        if not ready or self._history[-1].time != now or not self._preconditions_hold(now, None):
            return "hold"
        return self.analyze(self._history, now).decision

    def _prior_window(
        self, series: Sequence[ContractObservation], current_index: int
    ) -> list[ContractObservation]:
        prior = self.parameters.prior
        if prior.start is not None and prior.end is not None:
            start, end = prior.start, prior.end
            return [o for o in series[: current_index + 1] if start <= o.time.date() <= end]
        first = max(0, current_index - prior.lookback_bars)
        return list(series[first:current_index])
