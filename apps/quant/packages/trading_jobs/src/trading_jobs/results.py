"""A trading engine's result, as the trading job record stores it."""

from trading_engine.types import TradingResult

from .models import EquityPointJson, FillJson, TradingJobId, TradingJobResult


def result_record(trading_job_id: TradingJobId, result: TradingResult) -> TradingJobResult:
    stats = result.statistics
    return TradingJobResult(
        trading_job_id=trading_job_id,
        total_return=stats.total_return,
        cagr=stats.cagr,
        sharpe_ratio=stats.sharpe_ratio,
        sortino_ratio=stats.sortino_ratio,
        max_drawdown=stats.max_drawdown,
        win_rate=stats.win_rate,
        total_orders=stats.total_orders,
        extra_statistics=dict(stats.extra),
        equity_curve=[
            EquityPointJson(time=point.time.isoformat(), equity=point.equity)
            for point in result.equity_curve
        ],
        fills=[
            FillJson(
                time=fill.time.isoformat(),
                symbol=fill.symbol,
                quantity=fill.quantity,
                price=fill.price,
            )
            for fill in result.fills
        ],
    )
