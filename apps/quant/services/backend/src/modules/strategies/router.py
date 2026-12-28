from fastapi import APIRouter

from modules.users.dependencies import CurrentUser
from portable.strategies.registry import UnknownStrategyError

from .dependencies import StrategyServiceDep
from .errors import StrategyNotFoundError
from .schemas import AlgorithmRead, AnalysisRead, AnalysisRequest

router = APIRouter(prefix="/algorithms")


@router.get("", tags=["algorithms"])
async def list_algorithms(_: CurrentUser, strategies: StrategyServiceDep) -> list[AlgorithmRead]:
    return [AlgorithmRead.model_validate(strategy) for strategy in strategies.all()]


@router.get("/{key}", tags=["algorithms"])
async def read_algorithm(key: str, _: CurrentUser, strategies: StrategyServiceDep) -> AlgorithmRead:
    try:
        return AlgorithmRead.model_validate(strategies.describe(key))
    except UnknownStrategyError as error:
        raise StrategyNotFoundError(str(error)) from error


@router.post("/{key}/analysis", tags=["analysis"])
async def analyze(
    key: str, body: AnalysisRequest, _: CurrentUser, strategies: StrategyServiceDep
) -> AnalysisRead:
    try:
        report = await strategies.analyze(key, body.parameters, body.start, body.end, body.current)
    except UnknownStrategyError as error:
        raise StrategyNotFoundError(str(error)) from error
    return AnalysisRead.of(report)
