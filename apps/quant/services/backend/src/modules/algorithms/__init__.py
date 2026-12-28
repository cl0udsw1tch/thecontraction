"""Engine-agnostic trading algorithms.

Everything in this package is uploaded verbatim into vendor runtimes, so it must
stay standard-library only and Python 3.11-compatible. Register new algorithms
in ``ALGORITHMS``.
"""

from __future__ import annotations

from collections.abc import Mapping
from types import MappingProxyType
from typing import Any, Final

from .base import Algorithm, AlgorithmContext, AlgorithmParameters, Universe
from .iron_condor import IronCondor
from .kalman import KalmanFilter, RunningKalmanFilter

ALGORITHMS: Final[Mapping[str, type[Algorithm[Any]]]] = MappingProxyType(
    {algorithm.key: algorithm for algorithm in (IronCondor, KalmanFilter, RunningKalmanFilter)}
)

__all__ = ["ALGORITHMS", "Algorithm", "AlgorithmContext", "AlgorithmParameters", "Universe"]
