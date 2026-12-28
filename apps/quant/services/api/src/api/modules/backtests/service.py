from collections.abc import Sequence

from api.modules.configuration.service import ConfigurationService
from api.modules.users.models import UserId
from backtest_runs.errors import BacktestRunNotFoundError
from backtest_runs.models import BacktestRun, BacktestRunDetail, BacktestRunId, BacktestStatus
from backtest_runs.repository import BacktestRepository
from persistence.db.interface import TransactionScope
from portable.strategies.registry import StrategyRegistry
from portable.strategies.serialization import to_json

from .schemas import BacktestCreate


class BacktestService:
    """Queues backtest runs and reads them back. The backtests service executes them:
    its workers claim queued runs from the database, so nothing runs in the API."""

    def __init__(
        self,
        repository: TransactionScope[BacktestRepository],
        configuration: ConfigurationService,
        strategies: StrategyRegistry,
    ) -> None:
        self._repository = repository
        self._configuration = configuration
        self._strategies = strategies

    async def create(self, request: BacktestCreate, created_by: UserId) -> BacktestRun:
        """Validate the strategy's parameters and queue the run."""
        parameters = self._strategies.validate_parameters(request.strategy, request.parameters)
        configuration = await self._configuration.get()
        async with self._repository() as repository:
            return await repository.add(
                BacktestRun(
                    created_by_id=created_by,
                    strategy_key=request.strategy,
                    parameters=to_json(parameters),
                    backtester=request.backtester,
                    status=BacktestStatus.QUEUED,
                    start_date=request.start_date,
                    end_date=request.end_date,
                    initial_cash=request.initial_cash or configuration.default_initial_cash,
                )
            )

    async def get(self, run_id: BacktestRunId) -> BacktestRunDetail:
        async with self._repository() as repository:
            detail = await repository.get_detail(run_id)
        if detail is None:
            raise BacktestRunNotFoundError(f"No backtest run with id {run_id}")
        return detail

    async def recent(self, limit: int, offset: int) -> Sequence[BacktestRun]:
        async with self._repository() as repository:
            return await repository.recent(limit, offset)
