"""Gaussian state-space inference: Kalman and extended Kalman filtering.

State ``x`` evolves as ``x_t = F x_{t-1} + w_t``, ``w_t ~ N(0, Q)``, and is observed as
``z_t = h(x_t) + v_t``, ``v_t ~ N(0, R)``. A linear observation is ``h(x) = H x``; a
nonlinear one is linearized with its Jacobian at the predicted state (extended filter).
Bundled into vendor runtimes with the algorithms: numpy + stdlib, Python 3.11.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

Vector = NDArray[np.float64]
Matrix = NDArray[np.float64]


@dataclass(frozen=True)
class Gaussian:
    """A multivariate normal: the posterior (or prior) over the state."""

    mean: Vector
    cov: Matrix

    @property
    def std(self) -> Vector:
        return np.sqrt(np.clip(np.diag(self.cov), 0.0, None))


@dataclass(frozen=True)
class Observation:
    """One measurement: ``value ~ N(measure(x), noise)``, linearized by ``jacobian(x)``."""

    value: Vector
    measure: Callable[[Vector], Vector]
    jacobian: Callable[[Vector], Matrix]
    noise: Matrix


def predict(state: Gaussian, transition: Matrix, process_noise: Matrix) -> Gaussian:
    mean = transition @ state.mean
    cov = transition @ state.cov @ transition.T + process_noise
    return Gaussian(mean, _symmetric(cov))


def update(state: Gaussian, observation: Observation) -> Gaussian:
    """Condition on an observation. Joseph form keeps the covariance positive definite."""
    jacobian = observation.jacobian(state.mean)
    innovation = observation.value - observation.measure(state.mean)
    innovation_cov = jacobian @ state.cov @ jacobian.T + observation.noise
    gain = state.cov @ jacobian.T @ np.linalg.inv(innovation_cov)
    mean = state.mean + gain @ innovation
    identity = np.eye(len(state.mean))
    residual = identity - gain @ jacobian
    cov = residual @ state.cov @ residual.T + gain @ observation.noise @ gain.T
    return Gaussian(mean, _symmetric(cov))


def forecast(
    state: Gaussian, transition: Matrix, process_noise: Matrix, steps: int
) -> list[Gaussian]:
    """Predictive distributions 1..``steps`` ahead, with no further observations."""
    path: list[Gaussian] = []
    current = state
    for _ in range(steps):
        current = predict(current, transition, process_noise)
        path.append(current)
    return path


def transform(state: Gaussian, function: Callable[[Vector], Vector], jacobian: Matrix) -> Gaussian:
    """First-order (delta method) image of a Gaussian under ``function``."""
    return Gaussian(function(state.mean), _symmetric(jacobian @ state.cov @ jacobian.T))


def _symmetric(matrix: Matrix) -> Matrix:
    return (matrix + matrix.T) / 2
