from collections.abc import Sequence
from datetime import UTC, datetime

from api.modules.configuration.service import ConfigurationService
from api.modules.users.models import UserId
from database.interface import TransactionScope
from errors import InvalidRequestError
from historical_data.manager import HistoricalSources
from live_data.manager import LiveSources
from plugin_framework import VendorKey
from strategies.registry import StrategyRegistry
from strategies.serialization import to_json
from trading_jobs.errors import TradingJobFinishedError, TradingJobNotFoundError
from trading_jobs.models import (
    AccountMode,
    TradingJob,
    TradingJobDetail,
    TradingJobId,
    TradingJobStatus,
)
from trading_jobs.repository import TradingJobRepository

from .schemas import TradingJobCreate


class TradingJobService:
    """Records trading jobs and stop requests. The trading worker runs them: its workers
    claim pending trading jobs from the database, so nothing trades in the API."""

    def __init__(
        self,
        repository: TransactionScope[TradingJobRepository],
        configuration: ConfigurationService,
        historical_sources: HistoricalSources,
        live_sources: LiveSources,
        strategies: StrategyRegistry,
    ) -> None:
        self._repository = repository
        self._configuration = configuration
        self._historical_sources = historical_sources
        self._live_sources = live_sources
        self._strategies = strategies

    async def create(self, request: TradingJobCreate, created_by: UserId) -> TradingJob:
        """Validate the strategy and its data, then queue the trading job."""
        parameters = self._strategies.validate_parameters(request.strategy, request.parameters)
        if request.account_mode is AccountMode.LIVE:
            # Real money: the account is always named, never defaulted; the live data
            # source must be built. (The trading worker checks the broker's live account.)
            if request.broker is None:
                raise InvalidRequestError("A live trading job must name its broker")
            self._live_sources.require(VendorKey(request.data_source))
        else:
            chains = self._historical_sources.chains(VendorKey(request.data_source))
            if request.start_date is not None and request.end_date is not None:
                chains.coverage.require(
                    parameters.underlying, request.start_date, request.end_date, chains.name
                )
        configuration = await self._configuration.get()
        async with self._repository() as repository:
            return await repository.add(
                TradingJob(
                    created_by_id=created_by,
                    strategy_key=request.strategy,
                    parameters=to_json(parameters),
                    account_mode=request.account_mode,
                    data_source=request.data_source,
                    broker=request.broker,
                    start_date=request.start_date,
                    end_date=request.end_date,
                    status=TradingJobStatus.PENDING,
                    initial_cash=request.initial_cash or configuration.default_initial_cash,
                )
            )

    async def stop(self, trading_job_id: TradingJobId) -> TradingJob:
        """Stop a pending trading job now; ask the worker running one to stop it."""
        async with self._repository() as repository:
            trading_job = await repository.get_for_update(trading_job_id)
            if trading_job is None:
                raise TradingJobNotFoundError(f"No trading job {trading_job_id}")
            if trading_job.finished:
                raise TradingJobFinishedError(
                    f"Trading job {trading_job_id} already {trading_job.status}"
                )
            trading_job.request_stop(datetime.now(UTC))
            return trading_job

    async def get(self, trading_job_id: TradingJobId) -> TradingJobDetail:
        async with self._repository() as repository:
            detail = await repository.get_detail(trading_job_id)
        if detail is None:
            raise TradingJobNotFoundError(f"No trading job {trading_job_id}")
        return detail

    async def recent(self, limit: int, offset: int) -> Sequence[TradingJob]:
        async with self._repository() as repository:
            return await repository.recent(limit, offset)
