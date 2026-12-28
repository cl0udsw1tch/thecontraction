"""Performance statistics from a daily equity curve and closed trades."""

import math
from collections.abc import Sequence
from itertools import pairwise
from statistics import fmean, stdev
from typing import Final

from backtests.modules.backtesters.types import EquityPoint, Statistics

from .portfolio import ClosedTrade

_TRADING_DAYS_PER_YEAR: Final = 252
_DAYS_PER_YEAR: Final = 365.25


def compute_statistics(
    equity_curve: Sequence[EquityPoint], closed_trades: Sequence[ClosedTrade], orders: int
) -> Statistics:
    """Ratios are annualized from daily returns with a zero risk-free rate."""
    returns = [after.equity / before.equity - 1 for before, after in pairwise(equity_curve)]
    return Statistics(
        total_return=_total_return(equity_curve),
        cagr=_cagr(equity_curve),
        sharpe_ratio=_sharpe(returns),
        sortino_ratio=_sortino(returns),
        max_drawdown=_max_drawdown(equity_curve),
        win_rate=(
            sum(trade.pnl > 0 for trade in closed_trades) / len(closed_trades)
            if closed_trades
            else None
        ),
        total_orders=orders,
    )


def _total_return(curve: Sequence[EquityPoint]) -> float | None:
    return curve[-1].equity / curve[0].equity - 1 if len(curve) >= 2 else None


def _cagr(curve: Sequence[EquityPoint]) -> float | None:
    if len(curve) < 2 or curve[-1].equity <= 0:
        return None
    years = (curve[-1].time - curve[0].time).days / _DAYS_PER_YEAR
    if years <= 0:
        return None
    return float((curve[-1].equity / curve[0].equity) ** (1 / years) - 1)


def _sharpe(returns: Sequence[float]) -> float | None:
    if len(returns) < 2:
        return None
    volatility = stdev(returns)
    return fmean(returns) / volatility * math.sqrt(_TRADING_DAYS_PER_YEAR) if volatility else None


def _sortino(returns: Sequence[float]) -> float | None:
    if len(returns) < 2:
        return None
    downside = math.sqrt(fmean(min(r, 0.0) ** 2 for r in returns))
    return fmean(returns) / downside * math.sqrt(_TRADING_DAYS_PER_YEAR) if downside else None


def _max_drawdown(curve: Sequence[EquityPoint]) -> float | None:
    """Largest peak-to-trough fall as a positive fraction of the peak."""
    if not curve:
        return None
    peak = curve[0].equity
    worst = 0.0
    for point in curve:
        peak = max(peak, point.equity)
        if peak > 0:
            worst = max(worst, (peak - point.equity) / peak)
    return worst
