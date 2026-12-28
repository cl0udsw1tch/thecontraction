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

from bayes_broker.backtesting.repository import BacktestRepository
from bayes_broker.configuration.repository import ConfigurationRepository
from bayes_broker.health.repository import HealthRepository
from bayes_broker.models.repository import ModelRepository
from bayes_broker.paper_trading.repository import PaperTradingRepository
from bayes_broker.papers.repository import PaperRepository
from bayes_broker.plugins import Plugin
from bayes_broker.users.repository import UserRepository
from bayes_broker.watchlist.repository import WatchlistRepository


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
