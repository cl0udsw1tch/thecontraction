"""FastAPI dependencies for deployments: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from api.modules.configuration.dependencies import ConfigurationServiceDep
from persistence.db.interface import scope

from . import postgres
from .service import DeploymentService


def get_deployment_service(
    container: ContainerDep, configuration: ConfigurationServiceDep
) -> DeploymentService:
    return DeploymentService(
        scope(container.database, postgres.repository),
        configuration,
        container.brokers,
        container.strategies,
    )


DeploymentServiceDep = Annotated[DeploymentService, Depends(get_deployment_service)]
