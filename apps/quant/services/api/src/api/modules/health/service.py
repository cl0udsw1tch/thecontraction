from dataclasses import dataclass

from persistence.db.interface import TransactionScope

from .repository import HealthRepository


@dataclass(frozen=True, slots=True)
class HealthReport:
    database: bool

    @property
    def healthy(self) -> bool:
        return self.database


class HealthService:
    def __init__(self, repository: TransactionScope[HealthRepository]) -> None:
        self._repository = repository

    async def check(self) -> HealthReport:
        async with self._repository() as repository:
            return HealthReport(database=await repository.ping())
