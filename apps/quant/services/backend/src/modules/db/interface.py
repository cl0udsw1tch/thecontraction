"""The database contract.

Services reach storage only through a ``UnitOfWork``: one transaction plus a
repository per feature module. Each feature defines its repository interface in
its own ``repository.py``; a database plugin (a subpackage of ``db`` exposing
``PLUGIN: DatabasePlugin``) implements all of them.
"""

from collections.abc import Callable
from contextlib import AbstractAsyncContextManager
from dataclasses import dataclass
from typing import Protocol

from modules.backtesting.repository import BacktestRepository
from modules.configuration.repository import ConfigurationRepository
from modules.health.repository import HealthRepository
from modules.models.repository import ModelRepository
from modules.paper_trading.repository import PaperTradingRepository
from modules.papers.repository import PaperRepository
from modules.users.repository import UserRepository
from modules.watchlist.repository import WatchlistRepository
from plugins import Plugin


class UnitOfWork(Protocol):
    """One transaction and the repositories bound to it.

    Used as ``async with database.unit_of_work() as uow:``; it commits when the block
    exits cleanly and rolls back if it raises.
    """

    @property
    def users(self) -> UserRepository: ...

    @property
    def configuration(self) -> ConfigurationRepository: ...

    @property
    def backtests(self) -> BacktestRepository: ...

    @property
    def paper_trading(self) -> PaperTradingRepository: ...

    @property
    def health(self) -> HealthRepository: ...

    @property
    def watchlist(self) -> WatchlistRepository: ...

    @property
    def papers(self) -> PaperRepository: ...

    @property
    def models(self) -> ModelRepository: ...


type UnitOfWorkFactory = Callable[[], AbstractAsyncContextManager[UnitOfWork]]


class Database(Protocol):
    def unit_of_work(self) -> AbstractAsyncContextManager[UnitOfWork]: ...

    async def dispose(self) -> None: ...


type DatabaseFactory = Callable[[], Database]


@dataclass(frozen=True, slots=True, kw_only=True)
class DatabasePlugin(Plugin):
    factory: DatabaseFactory
