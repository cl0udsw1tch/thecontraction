"""Postgres tables and repository for deployments."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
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

from api.modules.deployments.models import (
    Deployment,
    DeploymentId,
    DeploymentStatus,
)
from api.modules.deployments.repository import DeploymentRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import (
    VENDOR_KEY_LENGTH,
    created_at_column,
    enum_column,
    mapper_registry,
    metadata,
)
from persistence.db.postgres.transaction import session_of

deployments: Final = Table(
    "deployments",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("created_by_id", Uuid, ForeignKey("users.id"), nullable=False, index=True),
    Column("strategy_key", String(64), nullable=False),
    Column("parameters", JSONB, nullable=False),
    Column("vendor", String(VENDOR_KEY_LENGTH), nullable=False),
    Column("engine_handle", String(255)),
    Column(
        "status",
        enum_column(DeploymentStatus, "deployment_status"),
        nullable=False,
        index=True,
    ),
    Column("initial_cash", Integer, nullable=False),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("stopped_at", DateTime(timezone=True)),
    created_at_column(),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
)

mapper_registry.map_imperatively(Deployment, deployments)


class PostgresDeploymentRepository(DeploymentRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def add(self, deployment: Deployment) -> Deployment:
        self._session.add(deployment)
        await self._session.flush()
        return deployment

    @override
    async def get(self, deployment_id: DeploymentId) -> Deployment | None:
        return await self._session.get(Deployment, deployment_id)

    @override
    async def get_for_update(self, deployment_id: DeploymentId) -> Deployment | None:
        return await self._session.get(Deployment, deployment_id, with_for_update=True)

    @override
    async def recent(self, limit: int, offset: int) -> Sequence[Deployment]:
        statement = (
            select(Deployment).order_by(deployments.c.created_at.desc()).limit(limit).offset(offset)
        )
        return (await self._session.scalars(statement)).all()


def repository(transaction: Transaction) -> DeploymentRepository:
    return PostgresDeploymentRepository(session_of(transaction))
