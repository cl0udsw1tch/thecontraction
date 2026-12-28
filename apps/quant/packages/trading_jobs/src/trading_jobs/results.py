"""A trading engine's result, as the deployment record stores it."""

from trading_engine.types import TradingResult

from .models import DeploymentId, DeploymentResult, EquityPointJson, FillJson


def result_record(deployment_id: DeploymentId, result: TradingResult) -> DeploymentResult:
    stats = result.statistics
    return DeploymentResult(
        deployment_id=deployment_id,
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
