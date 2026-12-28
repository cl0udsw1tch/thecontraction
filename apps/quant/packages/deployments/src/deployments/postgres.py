"""Postgres tables and repository for deployments, including the trading engine's claims."""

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

from deployments.models import (
    AccountMode,
    Deployment,
    DeploymentDetail,
    DeploymentId,
    DeploymentResult,
    DeploymentStatus,
)
from deployments.repository import DeploymentRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import (
    VENDOR_KEY_LENGTH,
    created_at_column,
    enum_column,
    mapper_registry,
    metadata,
)
from persistence.db.postgres.transaction import session_of
from persistence.queue import WorkerId

deployments: Final = Table(
    "deployments",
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
        enum_column(DeploymentStatus, "deployment_status"),
        nullable=False,
        index=True,
    ),
    Column("progress", Float, nullable=False, server_default="0"),
    Column("initial_cash", Integer, nullable=False),
    Column("stop_requested_at", DateTime(timezone=True)),
    Column("claimed_by", String(255)),
    Column("lease_expires_at", DateTime(timezone=True)),
    Column("attempts", Integer, nullable=False, server_default="0"),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("finished_at", DateTime(timezone=True)),
    created_at_column(),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
    CheckConstraint("end_date > start_date", name="date_range"),
    CheckConstraint("progress >= 0 AND progress <= 1", name="progress_fraction"),
    # Trading engines look for the oldest claimable deployment of their account mode.
    Index(
        "ix_deployments_claimable",
        "account_mode",
        "created_at",
        postgresql_where=text("status IN ('pending', 'running')"),
    ),
)

deployment_results: Final = Table(
    "deployment_results",
    metadata,
    Column(
        "deployment_id",
        Uuid,
        ForeignKey("deployments.id", ondelete="CASCADE"),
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

mapper_registry.map_imperatively(Deployment, deployments)
mapper_registry.map_imperatively(DeploymentResult, deployment_results)

_RESULT_COLUMNS: Final = tuple(
    column.name for column in deployment_results.columns if column.name != "deployment_id"
)


class PostgresDeploymentRepository(DeploymentRepository):
    def __init__(self, session: AsyncSession, account_mode: AccountMode | None) -> None:
        self._session = session
        self._account_mode = account_mode

    @override
    async def add(self, deployment: Deployment) -> Deployment:
        self._session.add(deployment)
        await self._session.flush()
        return deployment

    @override
    async def get(self, deployment_id: DeploymentId) -> Deployment | None:
        return await self._session.get(Deployment, deployment_id)

    @override
    async def get_detail(self, deployment_id: DeploymentId) -> DeploymentDetail | None:
        deployment = await self._session.get(Deployment, deployment_id)
        if deployment is None:
            return None
        result = await self._session.get(DeploymentResult, deployment_id)
        return DeploymentDetail(deployment, result)

    @override
    async def get_for_update(self, deployment_id: DeploymentId) -> Deployment | None:
        return await self._session.get(Deployment, deployment_id, with_for_update=True)

    @override
    async def recent(self, limit: int, offset: int) -> Sequence[Deployment]:
        statement = (
            select(Deployment).order_by(deployments.c.created_at.desc()).limit(limit).offset(offset)
        )
        return (await self._session.scalars(statement)).all()

    @override
    async def save_result(self, result: DeploymentResult) -> None:
        values = {name: getattr(result, name) for name in _RESULT_COLUMNS}
        statement = insert(deployment_results).values(deployment_id=result.deployment_id, **values)
        await self._session.execute(
            statement.on_conflict_do_update(
                index_elements=[deployment_results.c.deployment_id], set_=values
            )
        )

    @override
    async def next_claimable(self, now: datetime) -> Deployment | None:
        if self._account_mode is None:
            raise RuntimeError("Open the repository for an account mode to claim deployments")
        statement = (
            select(Deployment)
            .where(
                deployments.c.account_mode == self._account_mode,
                or_(
                    deployments.c.status == DeploymentStatus.PENDING,
                    and_(
                        deployments.c.status == DeploymentStatus.RUNNING,
                        or_(
                            deployments.c.lease_expires_at.is_(None),
                            deployments.c.lease_expires_at < now,
                        ),
                    ),
                ),
            )
            .order_by(deployments.c.created_at)
            .limit(1)
            .with_for_update(skip_locked=True)
        )
        return (await self._session.scalars(statement)).first()

    @override
    async def get_claimed(self, deployment_id: DeploymentId, worker: WorkerId) -> Deployment | None:
        statement = (
            select(Deployment)
            .where(deployments.c.id == deployment_id, deployments.c.claimed_by == worker)
            .with_for_update()
            .execution_options(populate_existing=True)
        )
        return (await self._session.scalars(statement)).first()


def repository(
    transaction: Transaction, account_mode: AccountMode | None = None
) -> DeploymentRepository:
    """``account_mode``: which deployments ``next_claimable`` offers (a trading engine
    runs one mode); not needed to read or record them."""
    return PostgresDeploymentRepository(session_of(transaction), account_mode)
