"""FastAPI dependencies for configuration: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep
from persistence.db.interface import scope

from . import postgres
from .service import ConfigurationService


def get_configuration_service(container: ContainerDep) -> ConfigurationService:
    return ConfigurationService(
        scope(container.database, postgres.repository), container.backtesters, container.brokers
    )


ConfigurationServiceDep = Annotated[ConfigurationService, Depends(get_configuration_service)]
