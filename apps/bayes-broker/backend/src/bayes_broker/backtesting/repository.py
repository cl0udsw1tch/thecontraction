from collections.abc import Sequence
from typing import Protocol

from .models import BacktestRun, BacktestRunDetail, BacktestRunId, BacktestRunResult


class BacktestRepository(Protocol):
    """Storage operations for backtest runs. Each database plugin implements this."""

    async def add(self, run: BacktestRun) -> BacktestRun: ...

    async def get(self, run_id: BacktestRunId) -> BacktestRun | None: ...

    async def get_detail(self, run_id: BacktestRunId) -> BacktestRunDetail | None: ...

    async def recent(self, limit: int, offset: int) -> Sequence[BacktestRun]: ...

    async def add_result(self, result: BacktestRunResult) -> None: ...
