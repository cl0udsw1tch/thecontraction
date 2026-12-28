import asyncio
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

import api.environment  # noqa: F401  (loads services/api/.env)
from api.tables import load_tables
from persistence.db.postgres.schema import metadata
from persistence.db.postgres.settings import load_settings

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

load_tables()  # every feature defines its own tables in its postgres.py
target_metadata = metadata
# Same source of truth as the app, so migrations can't drift onto another database.
database_url = str(load_settings().database_url)


def run_migrations_offline() -> None:
    context.configure(
        url=database_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata, compare_type=True)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    engine = create_async_engine(database_url, poolclass=pool.NullPool)
    async with engine.connect() as connection:
        await connection.run_sync(do_run_migrations)
    await engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
