"""FastAPI dependencies for analysis: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep

from .service import AnalysisService


def get_analysis_service(container: ContainerDep) -> AnalysisService:
    return AnalysisService(container.data_sources, container.algorithms)


AnalysisServiceDep = Annotated[AnalysisService, Depends(get_analysis_service)]
