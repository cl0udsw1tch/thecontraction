"""Value types exchanged between the runs module and backtesters."""

from dataclasses import dataclass
from datetime import date
from enum import StrEnum
from typing import NewType

from strategies import StrategyParameters
from trading_engine.types import EquityPoint, Fill, Statistics, TradingResult

RunHandle = NewType("RunHandle", str)
"""Opaque identifier for a submitted run. Only the backtester that issued it interprets it."""


class RunStatus(StrEnum):
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass(frozen=True, slots=True, kw_only=True)
class BacktestSpec:
    name: str
    strategy_key: str
    parameters: StrategyParameters
    start: date
    end: date
    initial_cash: int


@dataclass(frozen=True, slots=True)
class BacktestProgress:
    status: RunStatus
    progress: float  # 0.0 to 1.0
    error: str | None = None


# Backtesters report what a trading engine reports.
BacktestResult = TradingResult

__all__ = [
    "BacktestProgress",
    "BacktestResult",
    "BacktestSpec",
    "EquityPoint",
    "Fill",
    "RunHandle",
    "RunStatus",
    "Statistics",
]
