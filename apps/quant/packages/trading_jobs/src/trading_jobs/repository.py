from collections.abc import Sequence
from datetime import datetime
from typing import Protocol

from database.queue import WorkerId

from .models import TradingJob, TradingJobDetail, TradingJobId, TradingJobResult


class TradingJobRepository(Protocol):
    """Storage operations for trading jobs. Each database plugin implements this."""

    async def add(self, trading_job: TradingJob) -> TradingJob: ...

    async def get(self, trading_job_id: TradingJobId) -> TradingJob | None: ...

    async def get_detail(self, trading_job_id: TradingJobId) -> TradingJobDetail | None: ...

    async def get_for_update(self, trading_job_id: TradingJobId) -> TradingJob | None:
        """Read with an exclusive lock held until the unit of work ends, so a stop
        request and the worker's writes are serialized."""
        ...

    async def recent(self, limit: int, offset: int) -> Sequence[TradingJob]: ...

    async def save_result(self, result: TradingJobResult) -> None:
        """Insert or replace the trading job's result."""
        ...

    async def next_claimable(self, now: datetime) -> TradingJob | None:
        """The oldest trading job, in the account mode this repository was opened for,
        that is pending or running under a lease expired at ``now``; locked for this
        transaction and skipped by concurrent callers."""
        ...

    async def get_claimed(
        self, trading_job_id: TradingJobId, worker: WorkerId
    ) -> TradingJob | None:
        """The trading job, locked, while ``worker`` holds its claim."""
        ...
