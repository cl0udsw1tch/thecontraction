"""What a Bayesian algorithm reports when analysed over a contract's history.

Portable: stdlib only, Python 3.11.
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import Literal, Protocol, runtime_checkable

from market_types.market import ContractObservation, OptionContract

Decision = Literal["buy", "sell", "hold"]


@dataclass(frozen=True, slots=True)
class Estimate:
    """A Gaussian marginal. Its mean is also the MAP estimate."""

    mean: float
    std: float


@dataclass(frozen=True, slots=True)
class AnalysisPoint:
    time: datetime
    price: float  # Observed premium (mid).
    bid: float
    ask: float
    posterior: Estimate | None  # Latent premium; None outside the filtered span.
    forecast: Estimate | None  # Premium ``horizon`` steps ahead, made at this tick.
    signal: Decision | None  # None where the algorithm's preconditions don't hold.


@dataclass(frozen=True, slots=True)
class ForecastPoint:
    time: datetime
    steps_ahead: int
    estimate: Estimate


@dataclass(frozen=True, slots=True)
class StateEstimate:
    variable: str
    estimate: Estimate


@dataclass(frozen=True, slots=True)
class Analysis:
    points: tuple[AnalysisPoint, ...]
    prior_start: datetime
    prior_end: datetime
    current: datetime
    current_price: float
    forecast: tuple[ForecastPoint, ...]  # From the current tick, 1..horizon steps ahead.
    map_estimate: float  # Premium MAP at the horizon.
    decision: Decision
    state: tuple[StateEstimate, ...]  # Posterior of each random variable at the current tick.
    variables: tuple[str, ...]  # Random variables the model used, given the data.
    notes: tuple[str, ...]


@runtime_checkable
class BayesianStrategy(Protocol):
    """An algorithm that can be analysed over a contract's history."""

    @property
    def contract(self) -> OptionContract:
        """The contract the configuration fixes."""
        ...

    @property
    def data_source(self) -> str:
        """The vendor plugin key the configuration reads history from."""
        ...

    def history_start(self, start: date) -> date:
        """The earliest date of data needed to analyse from ``start`` (the prior window
        can reach back before it)."""
        ...

    def analyze(
        self, observations: Sequence[ContractObservation], current: datetime
    ) -> Analysis: ...
