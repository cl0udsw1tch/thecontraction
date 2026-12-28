"""The trading engine: one strategy over a stream of option chains, its orders executed at
a venue, accounted in a portfolio. Shared by the backtests simulator (a simulated venue
over held data) and the trading worker (paper: the same; live: a broker).
"""

from .execution import CrossSpread, ExecutionModel, FillModel, MidpointWithSlippage
from .loop import TradingLoop
from .types import EquityPoint, Fill, Statistics, TradingResult
from .venue import Execution, OrderTicket, SimulatedVenue, Venue

__all__ = [
    "CrossSpread",
    "EquityPoint",
    "Execution",
    "ExecutionModel",
    "Fill",
    "FillModel",
    "MidpointWithSlippage",
    "OrderTicket",
    "SimulatedVenue",
    "Statistics",
    "TradingLoop",
    "TradingResult",
    "Venue",
]
