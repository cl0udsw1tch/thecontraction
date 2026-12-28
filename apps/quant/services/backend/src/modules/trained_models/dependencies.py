"""FastAPI dependencies for models: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep
from modules.db.interface import scope

from . import postgres
from .service import TrainedModelService


def get_trained_model_service(container: ContainerDep) -> TrainedModelService:
    return TrainedModelService(scope(container.database, postgres.repository), container.store)


TrainedModelServiceDep = Annotated[TrainedModelService, Depends(get_trained_model_service)]
