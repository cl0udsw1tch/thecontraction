"""The in-house backtest engine.

``BacktestSimulation`` replays option chains through an algorithm; ``LocalBacktestEngine``
drives it from any vendor's ``MarketData`` feed behind the ``BacktestEngine`` port.
"""

from .execution import CrossSpread, ExecutionModel, FillModel, MidpointWithSlippage
from .local_engine import LocalBacktestEngine
from .simulation import BacktestSimulation

__all__ = [
    "BacktestSimulation",
    "CrossSpread",
    "ExecutionModel",
    "FillModel",
    "LocalBacktestEngine",
    "MidpointWithSlippage",
]
