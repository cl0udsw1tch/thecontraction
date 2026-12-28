"""Postgres tables and repository for models."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Column,
    DateTime,
    Integer,
    String,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
    func,
    select,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from modules.db.interface import Transaction
from modules.db.postgres.schema import enum_column, mapper_registry, metadata
from modules.db.postgres.transaction import session_of
from modules.trained_models.errors import ModelVersionConflictError
from modules.trained_models.models import ModelId, ModelOrigin, TrainedModel
from modules.trained_models.repository import ModelRepository

# The format is a plugin key, so a plain string rather than a CHECK-constrained enum:
# adding a format plugin needs no migration. Versions count up from 1 within a key.
trained_models: Final = Table(
    "trained_models",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("key", String(64), nullable=False),
    Column("version", Integer, nullable=False),
    Column("name", Text, nullable=False),
    Column("description", Text),
    Column("format", String(32), nullable=False),
    Column("origin", enum_column(ModelOrigin, "model_origin"), nullable=False),
    Column("sha256", String(64), nullable=False),
    Column("size_bytes", BigInteger, nullable=False),
    Column("storage_key", String(255), nullable=False),
    Column("source_repo", String(64)),
    Column("source_commit", String(40)),
    Column("source_path", Text),
    Column("trained_at", DateTime(timezone=True)),
    Column("parameters", JSONB, nullable=False, server_default="{}"),
    Column("metrics", JSONB, nullable=False, server_default="{}"),
    Column("registered_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    UniqueConstraint("key", "version"),
    CheckConstraint("version > 0", name="positive_model_version"),
)

mapper_registry.map_imperatively(TrainedModel, trained_models)


class PostgresModelRepository(ModelRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def all(self, key: str | None = None) -> Sequence[TrainedModel]:
        statement = select(TrainedModel).order_by(
            trained_models.c.key, trained_models.c.version.desc()
        )
        if key is not None:
            statement = statement.where(trained_models.c.key == key)
        return (await self._session.scalars(statement)).all()

    @override
    async def get(self, model_id: ModelId) -> TrainedModel | None:
        return await self._session.get(TrainedModel, model_id)

    @override
    async def latest_version(self, key: str) -> int | None:
        statement = select(func.max(trained_models.c.version)).where(trained_models.c.key == key)
        version: int | None = await self._session.scalar(statement)
        return version

    @override
    async def add(self, model: TrainedModel) -> TrainedModel:
        self._session.add(model)
        try:
            await self._session.flush()
        except IntegrityError as error:
            # The unique (key, version) constraint is the race-free check: two
            # registrations of one key can both read the same latest version.
            raise ModelVersionConflictError(
                f"{model.key} v{model.version} was registered by another request; retry"
            ) from error
        return model


def repository(transaction: Transaction) -> ModelRepository:
    return PostgresModelRepository(session_of(transaction))
