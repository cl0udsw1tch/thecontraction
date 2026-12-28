from collections.abc import Sequence
from typing import override

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.backtesting.models import (
    BacktestRun,
    BacktestRunDetail,
    BacktestRunId,
    BacktestRunResult,
)
from bayes_broker.backtesting.repository import BacktestRepository
from bayes_broker.db.postgres.tables import backtest_runs


class PostgresBacktestRepository(BacktestRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def add(self, run: BacktestRun) -> BacktestRun:
        self._session.add(run)
        await self._session.flush()
        return run

    @override
    async def get(self, run_id: BacktestRunId) -> BacktestRun | None:
        return await self._session.get(BacktestRun, run_id)

    @override
    async def get_detail(self, run_id: BacktestRunId) -> BacktestRunDetail | None:
        run = await self._session.get(BacktestRun, run_id)
        if run is None:
            return None
        return BacktestRunDetail(run, await self._session.get(BacktestRunResult, run_id))

    @override
    async def recent(self, limit: int, offset: int) -> Sequence[BacktestRun]:
        statement = (
            select(BacktestRun)
            .order_by(backtest_runs.c.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return (await self._session.scalars(statement)).all()

    @override
    async def add_result(self, result: BacktestRunResult) -> None:
        self._session.add(result)
        await self._session.flush()
