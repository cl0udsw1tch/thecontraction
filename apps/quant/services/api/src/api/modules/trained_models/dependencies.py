"""FastAPI dependencies for models: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from persistence.db.interface import scope
from trained_models import postgres
from trained_models.service import TrainedModelService


def get_trained_model_service(container: ContainerDep) -> TrainedModelService:
    return TrainedModelService(scope(container.database, postgres.repository), container.store)


TrainedModelServiceDep = Annotated[TrainedModelService, Depends(get_trained_model_service)]
