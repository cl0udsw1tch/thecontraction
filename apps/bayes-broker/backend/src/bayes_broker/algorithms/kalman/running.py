"""Running Kalman filter: the posterior is carried from bar to bar.

The prior is fitted once, on an explicit window or else on the first ``lookback_bars``
bars of the data. From the next bar on, every bar is predicted and updated, so the
posterior at a tick rests on all the data since the window. Q and R (and the fixed
volatility, when the data has no implied volatility) can be refitted every
``every_n_bars`` bars on the trailing ``window_bars`` bars; the state's mean and
covariance are kept through a refit.

Analysis and trading feed bars through the same ``_Run`` one at a time, so the signals
the analysis shows are the ones a backtest trades.

Portable: stdlib + numpy, Python 3.11.
"""

from __future__ import annotations

from collections import deque
from collections.abc import Sequence
from dataclasses import dataclass, field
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
from .model import ModelFitter, StateSpaceModel
from .settings import KalmanFilterParameters, PriorSettings

RECALIBRATION = (
    "Recalibration",
    r"Q_t,\;R_t = \widehat{\mathrm{Cov}}\left[\Delta x\right]_{(t-n,\,t-1]}"
    r"\ \text{every } m \text{ bars},\qquad \hat{x}_{t-1},\;P_{t-1}\ \text{kept}",
)


@dataclass(frozen=True, kw_only=True)
class RunningPriorSettings(PriorSettings):
    """The window of history the prior is fitted on, once, before the filter runs.

    An explicit ``start``/``end`` window is used as-is. Otherwise the prior is fitted
    on the first ``lookback_bars`` bars of the data.
    """


@dataclass(frozen=True, kw_only=True)
class RecalibrationSettings:
    """Refitting Q and R while the filter runs, on the bars just before the refit. The
    state's mean and covariance are kept."""

    every_n_bars: int = 0  # 0: never; the noise stays as fitted on the prior window.
    window_bars: int = 30

    def __post_init__(self) -> None:
        if self.every_n_bars < 0:
            raise ValueError("every_n_bars can't be negative")
        if self.window_bars < 3:
            raise ValueError("window_bars must be at least 3")


@dataclass(frozen=True, kw_only=True)
class RunningKalmanFilterParameters(KalmanFilterParameters):
    prior: RunningPriorSettings = field(default_factory=RunningPriorSettings)
    recalibration: RecalibrationSettings = field(default_factory=RecalibrationSettings)


class _Run:
    """The filter, advanced one bar at a time."""

    def __init__(self, fitter: ModelFitter, parameters: RunningKalmanFilterParameters) -> None:
        self._fitter = fitter
        self._prior = parameters.prior
        self._recalibration = parameters.recalibration
        self._window: list[ContractObservation] = []
        self._recent: deque[ContractObservation] = deque(maxlen=self._recalibration.window_bars)
        self._closed = False  # The prior window is complete, whether or not it was usable.
        self._state: Filtered | None = None
        self._steps_since_fit = 0
        self._notes: dict[str, None] = {}  # Ordered and deduplicated.

    @property
    def prior_window(self) -> Sequence[ContractObservation]:
        return self._window

    @property
    def notes(self) -> tuple[str, ...]:
        return tuple(self._notes)

    def push(self, observation: ContractObservation) -> Filtered | None:
        """Advance to ``observation``'s bar: the posterior there, or ``None`` while the
        prior window is open (or after it closed with too little data).

        Raises ``ValueError`` once, on the bar that closes a window too small to fit.
        """
        try:
            return self._advance(observation)
        finally:
            self._recent.append(observation)

    def _advance(self, observation: ContractObservation) -> Filtered | None:
        if not self._closed:
            if self._in_window(observation):
                return None
            self._closed = True
            if len(self._window) < 3:
                raise ValueError(
                    f"the prior window has {len(self._window)} observations; it needs at least 3"
                )
            model = self._fit(self._window)
            state = model.prior
        elif self._state is None:
            return None
        else:
            model, state = self._state.model, self._state.posterior
            every = self._recalibration.every_n_bars
            if every and self._steps_since_fit >= every:
                model = self._recalibrated(model)
        self._state = Filtered(model, model.step(state, observation))
        self._steps_since_fit += 1
        return self._state

    def _in_window(self, observation: ContractObservation) -> bool:
        """Whether the window is still open at this bar; collects the bar if it's in it."""
        start, end = self._prior.start, self._prior.end
        if start is not None and end is not None:
            day = observation.time.date()
            if day > end:
                return False
            if day >= start:
                self._window.append(observation)
            return True
        if len(self._window) >= self._prior.lookback_bars:
            return False
        self._window.append(observation)
        return True

    def _fit(self, window: Sequence[ContractObservation]) -> StateSpaceModel:
        model = self._fitter.fit(window)
        self._notes.update(dict.fromkeys(model.notes))
        self._steps_since_fit = 0
        return model

    def _recalibrated(self, model: StateSpaceModel) -> StateSpaceModel:
        refit = self._fit(tuple(self._recent))
        if refit.variables != model.variables:
            # The state's shape is fixed once the filter runs.
            self._notes["A recalibration was skipped: the trailing data had other variables."] = (
                None
            )
            return model
        return refit


class RunningKalmanFilter(KalmanAlgorithm[RunningKalmanFilterParameters]):
    key = "running_kalman_filter"
    name = "Running Kalman filter"
    description = (
        "The Kalman filter carried from bar to bar: the prior is fitted once, then every "
        "bar is predicted and updated, so the posterior keeps the whole history since "
        "the prior window. The noise covariances can be refitted on a trailing window "
        "without resetting the state."
    )
    parameters_type = RunningKalmanFilterParameters
    equations: ClassVar[tuple[tuple[str, str], ...]] = (
        STATE,
        OBSERVATION,
        PRIOR,
        PREDICT,
        UPDATE,
        RECALIBRATION,
        LINEARIZATION,
        FORECAST,
        DECISION,
    )

    def __init__(self, parameters: RunningKalmanFilterParameters) -> None:
        super().__init__(parameters)
        self._run = _Run(self._fitter, parameters)
        self._latest: tuple[ContractObservation, Filtered] | None = None

    def _filter(self, series: Sequence[ContractObservation], current_index: int) -> FilterRun:
        run = _Run(self._fitter, self.parameters)
        states: dict[int, Filtered] = {}
        for index in range(current_index + 1):
            filtered = run.push(series[index])
            if filtered is not None:
                states[index] = filtered
        return FilterRun(tuple(run.prior_window), states, run.notes)

    def _record(self, context: AlgorithmContext, observation: ContractObservation) -> None:
        try:
            filtered = self._run.push(observation)
        except ValueError as error:
            context.log(f"{self.key}: {error}; holding from now on")
            filtered = None
        self._latest = (observation, filtered) if filtered is not None else None

    def _live_decision(self, now: datetime) -> Decision:
        if self._latest is None:
            return "hold"
        observation, filtered = self._latest
        if observation.time != now or not self._preconditions_hold(now, None):
            return "hold"
        return self._decide(observation.mid, self._forecast(filtered, now))
