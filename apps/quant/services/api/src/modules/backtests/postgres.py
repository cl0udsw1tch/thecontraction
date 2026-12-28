"""Postgres tables and repository for backtesting."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Double,
    Float,
    ForeignKey,
    Integer,
    String,
    Table,
    Text,
    Uuid,
    select,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import AsyncSession

from modules.backtests.models import (
    BacktestRun,
    BacktestRunDetail,
    BacktestRunId,
    BacktestRunResult,
    BacktestStatus,
)
from modules.backtests.repository import BacktestRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import (
    VENDOR_KEY_LENGTH,
    created_at_column,
    enum_column,
    mapper_registry,
    metadata,
)
from persistence.db.postgres.transaction import session_of

backtest_runs: Final = Table(
    "backtest_runs",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("created_by_id", Uuid, ForeignKey("users.id"), nullable=False, index=True),
    Column("strategy_key", String(64), nullable=False),
    Column("parameters", JSONB, nullable=False),
    Column("vendor", String(VENDOR_KEY_LENGTH), nullable=False),
    Column("engine_handle", String(255)),
    Column(
        "status",
        enum_column(BacktestStatus, "backtest_status"),
        nullable=False,
        index=True,
    ),
    Column("progress", Float, nullable=False),
    Column("start_date", Date, nullable=False),
    Column("end_date", Date, nullable=False),
    Column("initial_cash", Integer, nullable=False),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("finished_at", DateTime(timezone=True)),
    created_at_column(),
    CheckConstraint("end_date > start_date", name="date_range"),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
    CheckConstraint("progress >= 0 AND progress <= 1", name="progress_fraction"),
)

# Headline statistics are columns so runs can be sorted and compared in SQL; the
# curve and fills are immutable documents always read whole, so JSONB.
backtest_results: Final = Table(
    "backtest_results",
    metadata,
    Column("run_id", Uuid, ForeignKey("backtest_runs.id", ondelete="CASCADE"), primary_key=True),
    Column("total_return", Double),
    Column("cagr", Double),
    Column("sharpe_ratio", Double),
    Column("sortino_ratio", Double),
    Column("max_drawdown", Double),
    Column("win_rate", Double),
    Column("total_orders", Integer),
    Column("extra_statistics", JSONB, nullable=False),
    Column("equity_curve", JSONB, nullable=False),
    Column("fills", JSONB, nullable=False),
)

mapper_registry.map_imperatively(BacktestRun, backtest_runs)
mapper_registry.map_imperatively(BacktestRunResult, backtest_results)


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


def repository(transaction: Transaction) -> BacktestRepository:
    return PostgresBacktestRepository(session_of(transaction))
