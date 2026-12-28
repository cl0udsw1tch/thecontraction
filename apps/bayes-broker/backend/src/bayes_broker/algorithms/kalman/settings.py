"""Configuration shared by the Kalman filters. Each variant may extend it.

Portable: stdlib only, Python 3.11.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, time
from typing import Literal

from bayes_broker.algorithms.base import AlgorithmParameters
from bayes_broker.algorithms.market import OptionContract


@dataclass(frozen=True, kw_only=True)
class InstrumentSettings:
    """The contract the algorithm models and trades. Fixed by the configuration."""

    contract: str = "SPY250620C00590000"  # OCC symbol.
    quantity: int = 1  # Contracts per entry.

    def __post_init__(self) -> None:
        OptionContract.from_symbol(self.contract)
        if self.quantity < 1:
            raise ValueError("quantity must be at least 1")


@dataclass(frozen=True, kw_only=True)
class DataSettings:
    source: str = "options_dataset_hist"  # A vendor plugin with historical data.
    use_underlying: bool = True  # Model the underlying jointly when the data has it.
    use_implied_volatility: bool = True  # Model IV jointly when the data has it.


@dataclass(frozen=True, kw_only=True)
class ScheduleSettings:
    """When the algorithm may act: its time-based preconditions."""

    start: date | None = None
    end: date | None = None
    weekdays: tuple[int, ...] = (0, 1, 2, 3, 4)  # Monday is 0.
    session_start: time | None = None  # New York time. None: the whole session.
    session_end: time | None = None
    every_n_bars: int = 1
    min_days_to_expiry: int = 1  # Stop acting this close to expiry.

    def __post_init__(self) -> None:
        if not self.weekdays or any(not 0 <= d <= 6 for d in self.weekdays):
            raise ValueError("weekdays must be values from 0 (Monday) to 6 (Sunday)")
        if self.every_n_bars < 1:
            raise ValueError("every_n_bars must be at least 1")
        if (self.session_start is None) != (self.session_end is None):
            raise ValueError("set both session_start and session_end, or neither")


@dataclass(frozen=True, kw_only=True)
class PriorSettings:
    """The window of history the prior is fitted on: the prior's domain.

    An explicit ``start``/``end`` window is used as-is. Otherwise the prior is fitted
    on the ``lookback_bars`` bars before the current tick.
    """

    start: date | None = None
    end: date | None = None
    lookback_bars: int = 30
    estimator: Literal["sample", "ewma"] = "sample"
    ewma_halflife_bars: int = 10
    variance_inflation: float = 1.0  # Scales the prior covariance P0 relative to Q.

    def __post_init__(self) -> None:
        if (self.start is None) != (self.end is None):
            raise ValueError("set both prior start and end, or neither")
        if self.start is not None and self.end is not None and self.end <= self.start:
            raise ValueError("prior end must be after its start")
        if self.lookback_bars < 3:
            raise ValueError("lookback_bars must be at least 3")
        if self.ewma_halflife_bars < 1 or self.variance_inflation <= 0:
            raise ValueError("ewma_halflife_bars and variance_inflation must be positive")


@dataclass(frozen=True, kw_only=True)
class LikelihoodSettings:
    """Observation model. ``gaussian_estimated`` fits the noise from the prior window
    (the premium's from its bid/ask spread); ``gaussian_fixed`` uses the given stds."""

    model: Literal["gaussian_estimated", "gaussian_fixed"] = "gaussian_estimated"
    premium_std: float = 0.05
    underlying_std: float = 0.05
    volatility_std: float = 0.005


@dataclass(frozen=True, kw_only=True)
class DynamicsSettings:
    """State transition. ``local_linear_trend`` applies to the premium-only model."""

    model: Literal["random_walk", "local_linear_trend"] = "random_walk"
    process_noise_scale: float = 1.0


@dataclass(frozen=True, kw_only=True)
class ForecastSettings:
    horizon_steps: int = 1

    def __post_init__(self) -> None:
        if not 1 <= self.horizon_steps <= 3:
            raise ValueError("horizon_steps must be between 1 and 3")


@dataclass(frozen=True, kw_only=True)
class DecisionSettings:
    threshold_sigmas: float = 0.0  # Act only when the forecast clears price by this many stds.
    allow_sell_to_open: bool = True  # On a sell signal while flat, write the contract.


@dataclass(frozen=True, kw_only=True)
class PricingSettings:
    model: str = "black_scholes"  # A pricing plugin.
    rate: float = 0.04
    dividend_yield: float = 0.013


@dataclass(frozen=True, kw_only=True)
class KalmanFilterParameters(AlgorithmParameters):
    instrument: InstrumentSettings = field(default_factory=InstrumentSettings)
    data: DataSettings = field(default_factory=DataSettings)
    schedule: ScheduleSettings = field(default_factory=ScheduleSettings)
    prior: PriorSettings = field(default_factory=PriorSettings)
    likelihood: LikelihoodSettings = field(default_factory=LikelihoodSettings)
    dynamics: DynamicsSettings = field(default_factory=DynamicsSettings)
    forecast: ForecastSettings = field(default_factory=ForecastSettings)
    decision: DecisionSettings = field(default_factory=DecisionSettings)
    pricing: PricingSettings = field(default_factory=PricingSettings)

    def __post_init__(self) -> None:
        root = OptionContract.from_symbol(self.instrument.contract).underlying
        if root != self.underlying:
            raise ValueError(
                f"underlying {self.underlying!r} doesn't match the contract's {root!r}"
            )
