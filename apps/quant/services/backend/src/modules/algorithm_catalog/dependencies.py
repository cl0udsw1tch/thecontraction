"""FastAPI dependencies for algorithm_catalog: its service, built from the application container."""

from typing import Annotated

from fastapi import Depends

from container import ContainerDep

from .service import AlgorithmCatalog


def get_algorithm_catalog(container: ContainerDep) -> AlgorithmCatalog:
    return container.algorithms


AlgorithmCatalogDep = Annotated[AlgorithmCatalog, Depends(get_algorithm_catalog)]
