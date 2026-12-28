import asyncio
import logging
import uuid
from collections.abc import Sequence
from datetime import timedelta

from bayes_broker.algorithm_catalog.service import AlgorithmCatalog
from bayes_broker.algorithms.serialization import to_json
from bayes_broker.db.interface import UnitOfWork, UnitOfWorkFactory
from bayes_broker.users.models import UserId
from bayes_broker.vendors.interface import BacktestEngine
from bayes_broker.vendors.manager import VendorManager
from bayes_broker.vendors.types import BacktestSpec, EngineHandle, EngineStatus

from .errors import BacktestRunNotFoundError
from .models import (
    BacktestRun,
    BacktestRunDetail,
    BacktestRunId,
    BacktestRunResult,
    BacktestStatus,
)
from .schemas import BacktestCreate

logger = logging.getLogger(__name__)


class BacktestService:
    def __init__(
        self,
        unit_of_work: UnitOfWorkFactory,
        vendors: VendorManager,
        algorithms: AlgorithmCatalog,
        poll_interval: timedelta,
    ) -> None:
        self._unit_of_work = unit_of_work
        self._vendors = vendors
        self._algorithms = algorithms
        self._poll_interval = poll_interval

    async def create(self, request: BacktestCreate, created_by: UserId) -> BacktestRun:
        """Validate and queue a run. Call ``execute`` afterwards to actually run it."""
        parameters = self._algorithms.parse_parameters(request.algorithm, request.parameters)
        async with self._unit_of_work() as uow:
            configuration = await uow.configuration.get()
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
            # Check against the engine now so a misconfigured vendor or a request
            # outside its data coverage is reported to the caller, not as a failed run.
            self._vendors.backtest_engine(run.vendor).validate(self._spec(run))
            return await uow.backtests.add(run)

    async def execute(self, run_id: BacktestRunId) -> None:
        """Drive a queued run to completion. Runs in the background after the response.

        Each database step is its own short transaction: vendor calls can take
        minutes, and no transaction should stay open across them.
        """
        try:
            async with self._unit_of_work() as uow:
                run = await _require(uow, run_id)
                engine = self._vendors.backtest_engine(run.vendor)
                spec = self._spec(run)
            handle = await engine.submit(spec)
            async with self._unit_of_work() as uow:
                (await _require(uow, run_id)).mark_running(handle)
            await self._await_completion(run_id, engine, handle)
        except Exception as error:
            # Background task boundary: nothing above us would record the failure.
            logger.exception("Backtest run %s failed", run_id)
            async with self._unit_of_work() as uow:
                (await _require(uow, run_id)).mark_failed(str(error))

    async def get(self, run_id: BacktestRunId) -> BacktestRunDetail:
        async with self._unit_of_work() as uow:
            detail = await uow.backtests.get_detail(run_id)
        if detail is None:
            raise BacktestRunNotFoundError(f"No backtest run with id {run_id}")
        return detail

    async def recent(self, limit: int, offset: int) -> Sequence[BacktestRun]:
        async with self._unit_of_work() as uow:
            return await uow.backtests.recent(limit, offset)

    def _spec(self, run: BacktestRun) -> BacktestSpec:
        return BacktestSpec(
            name=f"{run.algorithm_key}-{run.id}",
            algorithm_key=run.algorithm_key,
            parameters=self._algorithms.parse_parameters(run.algorithm_key, run.parameters),
            start=run.start_date,
            end=run.end_date,
            initial_cash=run.initial_cash,
        )

    async def _await_completion(
        self, run_id: BacktestRunId, engine: BacktestEngine, handle: EngineHandle
    ) -> None:
        while True:
            await asyncio.sleep(self._poll_interval.total_seconds())
            progress = await engine.progress(handle)
            match progress.status:
                case EngineStatus.RUNNING:
                    async with self._unit_of_work() as uow:
                        (await _require(uow, run_id)).report_progress(progress.progress)
                case EngineStatus.FAILED:
                    async with self._unit_of_work() as uow:
                        run = await _require(uow, run_id)
                        run.mark_failed(progress.error or "The engine reported a failure")
                    return
                case EngineStatus.COMPLETED:
                    result = await engine.result(handle)
                    async with self._unit_of_work() as uow:
                        (await _require(uow, run_id)).mark_completed()
                        record = BacktestRunResult.from_result(run_id, result)
                        await uow.backtests.add_result(record)
                    return


async def _require(uow: UnitOfWork, run_id: BacktestRunId) -> BacktestRun:
    run = await uow.backtests.get(run_id)
    if run is None:
        raise BacktestRunNotFoundError(f"No backtest run with id {run_id}")
    return run
