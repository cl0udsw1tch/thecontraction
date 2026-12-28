"""Kalman filters on one option contract's premium.

The variants share the configuration (``settings``), the data-adaptive state-space
model (``model``) and the analysis and trading plumbing (``base``). They differ only in
how the posterior reaches each tick:

- ``KalmanFilter`` (``windowed``) refits the prior on the window before each tick.
- ``RunningKalmanFilter`` (``running``) fits the prior once and carries the posterior
  from bar to bar.

Portable: stdlib + numpy, Python 3.11.
"""

from .running import RunningKalmanFilter
from .windowed import KalmanFilter

__all__ = ["KalmanFilter", "RunningKalmanFilter"]
