"""FastAPI dependencies for health: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from persistence.db.interface import scope

from . import postgres
from .service import HealthService


def get_health_service(container: ContainerDep) -> HealthService:
    return HealthService(scope(container.database, postgres.repository))


HealthServiceDep = Annotated[HealthService, Depends(get_health_service)]
