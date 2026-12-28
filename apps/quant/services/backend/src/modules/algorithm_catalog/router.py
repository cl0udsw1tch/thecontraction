from fastapi import APIRouter

from modules.users.dependencies import CurrentUser

from .dependencies import AlgorithmCatalogDep
from .errors import AlgorithmNotFoundError, UnknownAlgorithmError
from .schemas import AlgorithmRead

router = APIRouter(prefix="/algorithms", tags=["algorithms"])


@router.get("")
async def list_algorithms(_: CurrentUser, algorithms: AlgorithmCatalogDep) -> list[AlgorithmRead]:
    return [AlgorithmRead.model_validate(algorithm) for algorithm in algorithms.all()]


@router.get("/{key}")
async def read_algorithm(
    key: str, _: CurrentUser, algorithms: AlgorithmCatalogDep
) -> AlgorithmRead:
    try:
        return AlgorithmRead.model_validate(algorithms.describe(key))
    except UnknownAlgorithmError as error:
        raise AlgorithmNotFoundError(str(error)) from error
