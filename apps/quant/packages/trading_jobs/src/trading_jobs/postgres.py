"""Postgres tables and repository for trading jobs, including the trading worker's claims."""

from collections.abc import Sequence
from datetime import datetime
from typing import Final, override

from sqlalchemy import (
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Double,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Table,
    Text,
    Uuid,
    and_,
    func,
    or_,
    select,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, insert
from sqlalchemy.ext.asyncio import AsyncSession

from database.interface import Transaction
from database.postgres.schema import (
    VENDOR_KEY_LENGTH,
    created_at_column,
    enum_column,
    mapper_registry,
    metadata,
)
from database.postgres.transaction import session_of
from database.queue import WorkerId
from trading_jobs.models import (
    AccountMode,
    TradingJob,
    TradingJobDetail,
    TradingJobId,
    TradingJobResult,
    TradingJobStatus,
)
from trading_jobs.repository import TradingJobRepository

trading_jobs: Final = Table(
    "trading_jobs",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("created_by_id", Uuid, ForeignKey("users.id"), nullable=False, index=True),
    Column("strategy_key", String(64), nullable=False),
    Column("parameters", JSONB, nullable=False),
    Column("account_mode", enum_column(AccountMode, "account_mode"), nullable=False),
    Column("data_source", String(VENDOR_KEY_LENGTH), nullable=False),
    Column("broker", String(VENDOR_KEY_LENGTH)),
    Column("start_date", Date),
    Column("end_date", Date),
    Column(
        "status",
        enum_column(TradingJobStatus, "trading_job_status"),
        nullable=False,
        index=True,
    ),
    Column("progress", Float, nullable=False, server_default="0"),
    Column("initial_cash", Integer, nullable=False),
    Column("stop_requested_at", DateTime(timezone=True)),
    Column("claimed_by", String(255)),
    Column("lease_expires_at", DateTime(timezone=True)),
    Column("attempts", Integer, nullable=False, server_default="0"),
    Column("state", JSONB),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("finished_at", DateTime(timezone=True)),
    created_at_column(),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
    CheckConstraint("end_date > start_date", name="date_range"),
    CheckConstraint("progress >= 0 AND progress <= 1", name="progress_fraction"),
    # Trading workers look for the oldest claimable trading job of their account mode.
    Index(
        "ix_trading_jobs_claimable",
        "account_mode",
        "created_at",
        postgresql_where=text("status IN ('pending', 'running')"),
    ),
)

trading_job_results: Final = Table(
    "trading_job_results",
    metadata,
    Column(
        "trading_job_id",
        Uuid,
        ForeignKey("trading_jobs.id", ondelete="CASCADE"),
        primary_key=True,
    ),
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
    Column("updated_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
)

mapper_registry.map_imperatively(TradingJob, trading_jobs)
mapper_registry.map_imperatively(TradingJobResult, trading_job_results)

_RESULT_COLUMNS: Final = tuple(
    column.name for column in trading_job_results.columns if column.name != "trading_job_id"
)


class PostgresTradingJobRepository(TradingJobRepository):
    def __init__(self, session: AsyncSession, account_mode: AccountMode | None) -> None:
        self._session = session
        self._account_mode = account_mode

    @override
    async def add(self, trading_job: TradingJob) -> TradingJob:
        self._session.add(trading_job)
        await self._session.flush()
        return trading_job

    @override
    async def get(self, trading_job_id: TradingJobId) -> TradingJob | None:
        return await self._session.get(TradingJob, trading_job_id)

    @override
    async def get_detail(self, trading_job_id: TradingJobId) -> TradingJobDetail | None:
        trading_job = await self._session.get(TradingJob, trading_job_id)
        if trading_job is None:
            return None
        result = await self._session.get(TradingJobResult, trading_job_id)
        return TradingJobDetail(trading_job, result)

    @override
    async def get_for_update(self, trading_job_id: TradingJobId) -> TradingJob | None:
        return await self._session.get(TradingJob, trading_job_id, with_for_update=True)

    @override
    async def recent(self, limit: int, offset: int) -> Sequence[TradingJob]:
        statement = (
            select(TradingJob)
            .order_by(trading_jobs.c.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return (await self._session.scalars(statement)).all()

    @override
    async def save_result(self, result: TradingJobResult) -> None:
        values = {name: getattr(result, name) for name in _RESULT_COLUMNS}
        statement = insert(trading_job_results).values(
            trading_job_id=result.trading_job_id, **values
        )
        await self._session.execute(
            statement.on_conflict_do_update(
                index_elements=[trading_job_results.c.trading_job_id], set_=values
            )
        )

    @override
    async def next_claimable(self, now: datetime) -> TradingJob | None:
        if self._account_mode is None:
            raise RuntimeError("Open the repository for an account mode to claim trading jobs")
        statement = (
            select(TradingJob)
            .where(
                trading_jobs.c.account_mode == self._account_mode,
                or_(
                    trading_jobs.c.status == TradingJobStatus.PENDING,
                    and_(
                        trading_jobs.c.status == TradingJobStatus.RUNNING,
                        or_(
                            trading_jobs.c.lease_expires_at.is_(None),
                            trading_jobs.c.lease_expires_at < now,
                        ),
                    ),
                ),
            )
            .order_by(trading_jobs.c.created_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        return (await self._session.scalars(statement)).first()

    @override
    async def get_claimed(
        self, trading_job_id: TradingJobId, worker: WorkerId
    ) -> TradingJob | None:
        statement = (
            select(TradingJob)
            .where(trading_jobs.c.id == trading_job_id, trading_jobs.c.claimed_by == worker)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return (await self._session.scalars(statement)).first()


def repository(
    transaction: Transaction, account_mode: AccountMode | None = None
) -> TradingJobRepository:
    """``account_mode``: which trading jobs ``next_claimable`` offers (a trading worker
    runs one mode); not needed to read or record them."""
    return PostgresTradingJobRepository(session_of(transaction), account_mode)
