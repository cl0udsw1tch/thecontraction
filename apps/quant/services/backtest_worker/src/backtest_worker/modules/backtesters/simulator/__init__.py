"""The simulator: our own step-by-step backtester.

``SimulatorBacktester`` replays a data source's option chains through the shared
``trading_engine.TradingEngine`` on a ``SimulatedVenue``, behind the ``Backtester`` contract.
"""

from .backtester import SimulatorBacktester

__all__ = ["SimulatorBacktester"]
