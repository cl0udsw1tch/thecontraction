"""Kalman filter strategy plugin: refits the prior on the window before each tick.
The model lives in ``kalman/`` (``windowed.py``), shared with the running variant."""

from strategies.kalman import KalmanFilter
from strategies.plugin import strategy_plugin

PLUGIN = strategy_plugin(KalmanFilter)
