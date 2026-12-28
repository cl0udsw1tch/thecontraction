from collections.abc import Sequence
from datetime import datetime
from typing import Protocol

from persistence.queue import WorkerId

from .models import BacktestRun, BacktestRunDetail, BacktestRunId, BacktestRunResult


class BacktestRepository(Protocol):
    """Storage operations for backtest runs. Each database plugin implements this."""

    async def add(self, run: BacktestRun) -> BacktestRun: ...

    async def get(self, run_id: BacktestRunId) -> BacktestRun | None: ...

    async def get_detail(self, run_id: BacktestRunId) -> BacktestRunDetail | None: ...

    async def recent(self, limit: int, offset: int) -> Sequence[BacktestRun]: ...

    async def add_result(self, result: BacktestRunResult) -> None: ...

    async def next_claimable(self, now: datetime) -> BacktestRun | None:
        """The oldest run that is queued, or running under a lease expired at ``now``,
        locked for this transaction. Concurrent callers never get the same run: a run
        locked by another transaction is skipped, not waited for."""
        ...

    async def get_claimed(self, run_id: BacktestRunId, worker: WorkerId) -> BacktestRun | None:
        """The run, locked for this transaction, if ``worker`` still holds its claim;
        ``None`` once its lease went to another worker or the run finished."""
        ...
