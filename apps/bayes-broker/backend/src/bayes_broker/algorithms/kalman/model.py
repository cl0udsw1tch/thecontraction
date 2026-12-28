"""The data-adaptive state-space model behind the Kalman filters.

With only option quotes, the hidden state is the premium itself (a random walk, or a
local linear trend). When the underlying price is available the state becomes the
underlying, plus implied volatility when that is available too, each a Gaussian random
walk with correlated shocks. The premium is then an observation of the state through
the pricing model, linearized with the option's delta and vega (an extended Kalman
filter). Variables missing from the data are left out of the model.

Portable: stdlib + numpy, Python 3.11.
"""

from __future__ import annotations

from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta

import numpy as np

from bayes_broker.algorithms.analysis import Estimate, ForecastPoint
from bayes_broker.algorithms.market import ContractObservation, OptionContract
from bayes_broker.inference.kalman import (
    Gaussian,
    Matrix,
    Observation,
    Vector,
    predict,
    update,
)
from bayes_broker.inference.kalman import forecast as forecast_states
from bayes_broker.pricing.interface import OptionPricer, PricingInputs

from .settings import KalmanFilterParameters

_DAYS_PER_YEAR = 365.0
_JITTER = 1e-10  # Keeps estimated covariances invertible on flat series.


@dataclass(frozen=True)
class StateSpaceModel:
    """A fitted state-space model: dynamics, prior, and how the state is observed."""

    variables: tuple[str, ...]  # State components, e.g. ("underlying", "volatility").
    transition: Matrix
    process_noise: Matrix
    prior: Gaussian
    measurement_variance: Mapping[str, float]
    premium: Callable[[Vector, float], float]  # (state, years to expiry) -> premium
    premium_gradient: Callable[[Vector, float], Vector]
    years_to_expiry: Callable[[datetime], float]
    notes: tuple[str, ...]

    def premium_estimate(self, state: Gaussian, when: datetime) -> Estimate:
        years = self.years_to_expiry(when)
        gradient = self.premium_gradient(state.mean, years)
        variance = float(gradient @ state.cov @ gradient)
        return Estimate(self.premium(state.mean, years), float(np.sqrt(max(variance, 0.0))))

    def step(self, state: Gaussian, observation: ContractObservation) -> Gaussian:
        """Predict one bar ahead of ``state``, then condition on ``observation``."""
        predicted = predict(state, self.transition, self.process_noise)
        return update(predicted, self.observation(observation))

    def observation(self, observation: ContractObservation) -> Observation:
        """The measurements available at this bar, as one stacked observation."""
        years = self.years_to_expiry(observation.time)
        rows: list[tuple[float, Callable[[Vector], float], Callable[[Vector], Vector], float]] = []
        size = len(self.variables)
        if "underlying" in self.variables and observation.underlying_price is not None:
            rows.append(
                (
                    observation.underlying_price,
                    lambda x: float(x[0]),
                    lambda x: np.eye(size)[0],
                    self.measurement_variance["underlying"],
                )
            )
        if "volatility" in self.variables and observation.implied_volatility is not None:
            rows.append(
                (
                    observation.implied_volatility,
                    lambda x: float(x[1]),
                    lambda x: np.eye(size)[1],
                    self.measurement_variance["volatility"],
                )
            )
        rows.append(
            (
                observation.mid,
                lambda x: self.premium(x, years),
                lambda x: self.premium_gradient(x, years),
                self.measurement_variance["premium"],
            )
        )
        return Observation(
            value=np.array([r[0] for r in rows], dtype=np.float64),
            measure=lambda x: np.array([r[1](x) for r in rows], dtype=np.float64),
            jacobian=lambda x: np.vstack([r[2](x) for r in rows]),
            noise=np.diag([r[3] for r in rows]),
        )

    def forecast(self, state: Gaussian, start: datetime, steps: int) -> list[ForecastPoint]:
        """The premium 1..``steps`` business days after ``start``, with no further data."""
        path = forecast_states(state, self.transition, self.process_noise, steps)
        points = []
        when = start
        for k, predicted in enumerate(path, start=1):
            when = _next_business_day(when)
            points.append(ForecastPoint(when, k, self.premium_estimate(predicted, when)))
        return points


class ModelFitter:
    """Fits the state-space model on a window of history, shaped by what the data has."""

    def __init__(
        self, parameters: KalmanFilterParameters, contract: OptionContract, pricer: OptionPricer
    ) -> None:
        self._parameters = parameters
        self._contract = contract
        self._pricer = pricer

    def years_to_expiry(self, when: datetime) -> float:
        return max((self._contract.expiry - when.date()).days, 0) / _DAYS_PER_YEAR

    def fit(self, window: Sequence[ContractObservation]) -> StateSpaceModel:
        p = self._parameters
        notes: list[str] = []
        joint = p.data.use_underlying and all(o.underlying_price is not None for o in window)
        with_iv = (
            joint
            and p.data.use_implied_volatility
            and all(o.implied_volatility is not None for o in window)
        )
        if p.data.use_underlying and not joint:
            notes.append("No underlying price in the data: modelling the premium alone.")
        if joint and p.data.use_implied_volatility and not with_iv:
            notes.append("No implied volatility in the data: volatility held fixed.")
        mids = np.array([o.mid for o in window], dtype=np.float64)
        premium_variance = self._premium_noise(window)

        if not joint:
            return self._premium_only_model(mids, premium_variance, notes)

        if p.dynamics.model == "local_linear_trend":
            notes.append(
                "Local linear trend applies to the premium-only model; using a random walk."
            )
        columns = [[o.underlying_price or 0.0 for o in window]]
        variables: tuple[str, ...] = ("underlying",)
        if with_iv:
            columns.append([o.implied_volatility or 0.0 for o in window])
            variables = ("underlying", "volatility")
        levels = np.array(columns, dtype=np.float64).T
        process_noise = self._increment_covariance(np.diff(levels, axis=0))
        fixed_volatility = None if with_iv else self._fixed_volatility(window)
        measurement = {
            "premium": premium_variance,
            "underlying": self._fixed_or(
                p.likelihood.underlying_std, (1e-4 * float(levels[:, 0].mean())) ** 2
            ),
        }
        if with_iv:
            iv_increments = np.diff(levels[:, 1])
            measurement["volatility"] = self._fixed_or(
                p.likelihood.volatility_std, max(0.25 * float(iv_increments.var()), 1e-8)
            )

        def premium(state: Vector, years: float) -> float:
            return self._pricer.price(self._inputs(state, years, fixed_volatility))

        def premium_gradient(state: Vector, years: float) -> Vector:
            greeks = self._pricer.greeks(self._inputs(state, years, fixed_volatility))
            row = [greeks.delta, greeks.vega] if with_iv else [greeks.delta]
            return np.array(row, dtype=np.float64)

        return StateSpaceModel(
            variables=variables,
            transition=np.eye(len(variables)),
            process_noise=process_noise,
            prior=Gaussian(levels[-1].copy(), process_noise * p.prior.variance_inflation),
            measurement_variance=measurement,
            premium=premium,
            premium_gradient=premium_gradient,
            years_to_expiry=self.years_to_expiry,
            notes=tuple(notes),
        )

    def _premium_only_model(
        self, mids: Vector, premium_variance: float, notes: list[str]
    ) -> StateSpaceModel:
        p = self._parameters
        increments = np.diff(mids)
        level_variance = float(self._increment_covariance(increments[:, None])[0, 0])
        if p.dynamics.model == "local_linear_trend":
            transition = np.array([[1.0, 1.0], [0.0, 1.0]])
            process_noise = np.diag([level_variance, level_variance * 0.01])
            mean = np.array([mids[-1], float(increments.mean())])
            variables: tuple[str, ...] = ("premium", "trend")
            selector = np.array([1.0, 0.0])
        else:
            transition = np.eye(1)
            process_noise = np.array([[level_variance]])
            mean = np.array([mids[-1]])
            variables = ("premium",)
            selector = np.array([1.0])
        return StateSpaceModel(
            variables=variables,
            transition=transition,
            process_noise=process_noise,
            prior=Gaussian(mean, process_noise * p.prior.variance_inflation),
            measurement_variance={"premium": premium_variance},
            premium=lambda state, years: float(selector @ state),
            premium_gradient=lambda state, years: selector,
            years_to_expiry=self.years_to_expiry,
            notes=tuple(notes),
        )

    def _premium_noise(self, window: Sequence[ContractObservation]) -> float:
        estimated = float(np.mean([((o.ask - o.bid) / 2) ** 2 for o in window]))
        return self._fixed_or(self._parameters.likelihood.premium_std, max(estimated, 1e-6))

    def _fixed_or(self, std: float, estimated_variance: float) -> float:
        if self._parameters.likelihood.model == "gaussian_fixed":
            return std**2
        return estimated_variance

    def _increment_covariance(self, increments: Matrix) -> Matrix:
        prior = self._parameters.prior
        if prior.estimator == "ewma":
            ages = np.arange(len(increments))[::-1]
            weights = 0.5 ** (ages / prior.ewma_halflife_bars)
            weights /= weights.sum()
            centred = increments - weights @ increments
            covariance = (centred * weights[:, None]).T @ centred
        else:
            covariance = np.atleast_2d(np.cov(increments, rowvar=False))
        scale = self._parameters.dynamics.process_noise_scale
        return np.asarray(covariance * scale + np.eye(len(covariance)) * _JITTER, dtype=np.float64)

    def _fixed_volatility(self, window: Sequence[ContractObservation]) -> float:
        implied = [
            self._pricer.implied_volatility(
                o.mid,
                self._inputs(
                    np.array([o.underlying_price or 0.0]), self.years_to_expiry(o.time), 0.2
                ),
            )
            for o in window
        ]
        values = [v for v in implied if v is not None]
        return float(np.median(values)) if values else 0.2

    def _inputs(self, state: Vector, years: float, fixed_volatility: float | None) -> PricingInputs:
        volatility = fixed_volatility if fixed_volatility is not None else float(state[1])
        return PricingInputs(
            underlying_price=max(float(state[0]), 1e-6),
            strike=self._contract.strike,
            years_to_expiry=max(years, 0.0),
            volatility=max(volatility, 1e-4),
            right=self._contract.right,
            rate=self._parameters.pricing.rate,
            dividend_yield=self._parameters.pricing.dividend_yield,
        )


def _next_business_day(when: datetime) -> datetime:
    following = when + timedelta(days=1)
    while following.weekday() >= 5:
        following += timedelta(days=1)
    return following
