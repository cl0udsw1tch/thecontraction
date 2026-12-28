"""The database contract.

A database plugin (a subpackage of ``db`` exposing ``PLUGIN: DatabasePlugin``) provides
connections and transactions, and nothing feature-specific. Each feature defines its
repository contract in ``repository.py`` and its database implementation next to it
(``postgres.py``), built on an open ``Transaction``. A service receives a
``TransactionScope`` for its own repository and never sees the transaction itself.
"""

from collections.abc import AsyncIterator, Callable
from contextlib import AbstractAsyncContextManager, asynccontextmanager
from dataclasses import dataclass
from typing import Protocol

from plugin_framework import Plugin


class Transaction(Protocol):
    """An open transaction. Opaque here: a feature's database code unwraps it (for
    Postgres, with ``db.postgres.transaction.session_of``)."""


type TransactionScope[R] = Callable[[], AbstractAsyncContextManager[R]]
"""Opens a transaction and yields a repository bound to it, as
``async with scope() as repository:``. Commits when the block exits cleanly and rolls
back if it raises."""


class Database(Protocol):
    def transaction(self) -> AbstractAsyncContextManager[Transaction]: ...

    async def dispose(self) -> None: ...


def scope[R](database: Database, repository: Callable[[Transaction], R]) -> TransactionScope[R]:
    """A ``TransactionScope`` that builds ``repository`` on each new transaction."""

    @asynccontextmanager
    async def open_scope() -> AsyncIterator[R]:
        async with database.transaction() as transaction:
            yield repository(transaction)

    return open_scope


type DatabaseFactory = Callable[[], Database]


@dataclass(frozen=True, slots=True, kw_only=True)
class DatabasePlugin(Plugin):
    factory: DatabaseFactory
