from dataclasses import dataclass

from bayes_broker.db.interface import UnitOfWorkFactory


@dataclass(frozen=True, slots=True)
class HealthReport:
    database: bool

    @property
    def healthy(self) -> bool:
        return self.database


class HealthService:
    def __init__(self, unit_of_work: UnitOfWorkFactory) -> None:
        self._unit_of_work = unit_of_work

    async def check(self) -> HealthReport:
        async with self._unit_of_work() as uow:
            return HealthReport(database=await uow.health.ping())
