"""The simulator: our own step-by-step backtester.

``BacktestSimulation`` replays option chains through an algorithm; ``SimulatorBacktester``
drives it from a data source's ``ChainSource`` behind the ``Backtester`` contract.
"""

from .backtester import SimulatorBacktester
from .execution import CrossSpread, ExecutionModel, FillModel, MidpointWithSlippage
from .simulation import BacktestSimulation

__all__ = [
    "BacktestSimulation",
    "CrossSpread",
    "ExecutionModel",
    "FillModel",
    "MidpointWithSlippage",
    "SimulatorBacktester",
]
