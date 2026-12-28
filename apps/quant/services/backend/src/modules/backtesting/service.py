import asyncio
import logging
import uuid
from collections.abc import Sequence
from datetime import timedelta

from modules.backtesters.interface import Backtester
from modules.backtesters.manager import Backtesters
from modules.backtesters.types import BacktestSpec, RunHandle, RunStatus
from modules.configuration.service import ConfigurationService
from modules.db.interface import TransactionScope
from modules.users.models import UserId
from portable.strategies.registry import StrategyRegistry
from portable.strategies.serialization import to_json

from .errors import BacktestRunNotFoundError
from .models import (
    BacktestRun,
    BacktestRunDetail,
    BacktestRunId,
    BacktestRunResult,
    BacktestStatus,
)
from .repository import BacktestRepository
from .schemas import BacktestCreate

logger = logging.getLogger(__name__)


class BacktestService:
    def __init__(
        self,
        repository: TransactionScope[BacktestRepository],
        configuration: ConfigurationService,
        backtesters: Backtesters,
        strategies: StrategyRegistry,
        poll_interval: timedelta,
    ) -> None:
        self._repository = repository
        self._configuration = configuration
        self._backtesters = backtesters
        self._strategies = strategies
        self._poll_interval = poll_interval

    async def create(self, request: BacktestCreate, created_by: UserId) -> BacktestRun:
        """Validate and queue a run. Call ``execute`` afterwards to actually run it."""
        parameters = self._strategies.validate_parameters(request.algorithm, request.parameters)
        configuration = await self._configuration.get()
        async with self._repository() as repository:
            run = BacktestRun(
                id=BacktestRunId(uuid.uuid4()),
                created_by_id=created_by,
                algorithm_key=request.algorithm,
                parameters=to_json(parameters),
                vendor=configuration.backtest_vendor,
                status=BacktestStatus.QUEUED,
                start_date=request.start_date,
                end_date=request.end_date,
                initial_cash=request.initial_cash or configuration.default_initial_cash,
            )
            # Check against the backtester now so a misconfigured vendor or a request
            # outside its data coverage is reported to the caller, not as a failed run.
            self._backtesters.get(run.vendor).validate(self._spec(run))
            return await repository.add(run)

    async def execute(self, run_id: BacktestRunId) -> None:
        """Drive a queued run to completion. Runs in the background after the response.

        Each database step is its own short transaction: vendor calls can take
        minutes, and no transaction should stay open across them.
        """
        try:
            async with self._repository() as repository:
                run = await _require(repository, run_id)
                backtester = self._backtesters.get(run.vendor)
                spec = self._spec(run)
            handle = await backtester.submit(spec)
            async with self._repository() as repository:
                (await _require(repository, run_id)).mark_running(handle)
            await self._await_completion(run_id, backtester, handle)
        except Exception as error:
            # Background task boundary: nothing above us would record the failure.
            logger.exception("Backtest run %s failed", run_id)
            async with self._repository() as repository:
                (await _require(repository, run_id)).mark_failed(str(error))

    async def get(self, run_id: BacktestRunId) -> BacktestRunDetail:
        async with self._repository() as repository:
            detail = await repository.get_detail(run_id)
        if detail is None:
            raise BacktestRunNotFoundError(f"No backtest run with id {run_id}")
        return detail

    async def recent(self, limit: int, offset: int) -> Sequence[BacktestRun]:
        async with self._repository() as repository:
            return await repository.recent(limit, offset)

    def _spec(self, run: BacktestRun) -> BacktestSpec:
        return BacktestSpec(
            name=f"{run.algorithm_key}-{run.id}",
            algorithm_key=run.algorithm_key,
            parameters=self._strategies.validate_parameters(run.algorithm_key, run.parameters),
            start=run.start_date,
            end=run.end_date,
            initial_cash=run.initial_cash,
        )

    async def _await_completion(
        self, run_id: BacktestRunId, backtester: Backtester, handle: RunHandle
    ) -> None:
        while True:
            await asyncio.sleep(self._poll_interval.total_seconds())
            progress = await backtester.progress(handle)
            match progress.status:
                case RunStatus.RUNNING:
                    async with self._repository() as repository:
                        (await _require(repository, run_id)).report_progress(progress.progress)
                case RunStatus.FAILED:
                    async with self._repository() as repository:
                        run = await _require(repository, run_id)
                        run.mark_failed(progress.error or "The backtester reported a failure")
                    return
                case RunStatus.COMPLETED:
                    result = await backtester.result(handle)
                    async with self._repository() as repository:
                        (await _require(repository, run_id)).mark_completed()
                        record = BacktestRunResult.from_result(run_id, result)
                        await repository.add_result(record)
                    return


async def _require(repository: BacktestRepository, run_id: BacktestRunId) -> BacktestRun:
    run = await repository.get(run_id)
    if run is None:
        raise BacktestRunNotFoundError(f"No backtest run with id {run_id}")
    return run
