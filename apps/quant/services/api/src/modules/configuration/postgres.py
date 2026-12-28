"""Postgres tables and repository for configuration."""

from typing import Final, override

from sqlalchemy import (
    CheckConstraint,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    SmallInteger,
    String,
    Table,
    Uuid,
    func,
)
from sqlalchemy.ext.asyncio import AsyncSession

from modules.configuration.models import SINGLETON_ID, AppConfiguration
from modules.configuration.repository import ConfigurationRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import VENDOR_KEY_LENGTH, mapper_registry, metadata
from persistence.db.postgres.transaction import session_of

app_configuration: Final = Table(
    "app_configuration",
    metadata,
    Column("id", SmallInteger, primary_key=True),
    Column("backtest_vendor", String(VENDOR_KEY_LENGTH), nullable=False),
    Column("paper_trading_vendor", String(VENDOR_KEY_LENGTH)),
    Column("default_initial_cash", Integer, nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    Column("updated_by_id", Uuid, ForeignKey("users.id", ondelete="SET NULL")),
    CheckConstraint(f"id = {SINGLETON_ID}", name="single_row"),
    CheckConstraint("default_initial_cash > 0", name="positive_initial_cash"),
)

mapper_registry.map_imperatively(AppConfiguration, app_configuration)


class PostgresConfigurationRepository(ConfigurationRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def get(self) -> AppConfiguration:
        configuration = await self._session.get(AppConfiguration, SINGLETON_ID)
        if configuration is None:
            # The initial migration seeds this row; its absence means an unmigrated database.
            raise RuntimeError("app_configuration row is missing; run the database migrations")
        return configuration


def repository(transaction: Transaction) -> ConfigurationRepository:
    return PostgresConfigurationRepository(session_of(transaction))
