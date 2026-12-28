"""FastAPI dependencies for papers: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from api.container import ContainerDep
from persistence.db.interface import scope

from . import postgres
from .service import PaperService


def get_paper_service(container: ContainerDep) -> PaperService:
    return PaperService(scope(container.database, postgres.repository), container.store)


PaperServiceDep = Annotated[PaperService, Depends(get_paper_service)]
