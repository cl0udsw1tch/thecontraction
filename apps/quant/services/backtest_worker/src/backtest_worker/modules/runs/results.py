"""Backtester output, as the run record stores it."""

from backtest_jobs.models import BacktestRunId, BacktestRunResult, EquityPointJson, FillJson
from backtest_worker.modules.backtesters.types import BacktestResult


def result_record(run_id: BacktestRunId, result: BacktestResult) -> BacktestRunResult:
    stats = result.statistics
    return BacktestRunResult(
        run_id=run_id,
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
