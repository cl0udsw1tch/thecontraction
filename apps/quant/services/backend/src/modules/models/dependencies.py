"""FastAPI dependencies for models: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep
from modules.db.interface import scope

from . import postgres
from .service import ModelService


def get_model_service(container: ContainerDep) -> ModelService:
    return ModelService(scope(container.database, postgres.repository), container.store)


ModelServiceDep = Annotated[ModelService, Depends(get_model_service)]
