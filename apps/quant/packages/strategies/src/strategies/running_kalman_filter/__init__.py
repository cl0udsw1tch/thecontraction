"""Running Kalman filter strategy plugin: fits the prior once and carries the posterior
from bar to bar. The model lives in ``kalman/`` (``running.py``)."""

from strategies.kalman import RunningKalmanFilter
from strategies.plugin import strategy_plugin

PLUGIN = strategy_plugin(RunningKalmanFilter)
