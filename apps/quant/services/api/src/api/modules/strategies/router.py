from fastapi import APIRouter

from api.modules.users.dependencies import CurrentUser
from portable.strategies.registry import UnknownStrategyError

from .dependencies import StrategyServiceDep
from .errors import StrategyNotFoundError
from .schemas import AnalysisRead, AnalysisRequest, StrategyRead

router = APIRouter(prefix="/strategies", tags=["strategies"])


@router.get("")
async def list_strategies(_: CurrentUser, strategies: StrategyServiceDep) -> list[StrategyRead]:
    return [StrategyRead.model_validate(strategy) for strategy in strategies.all()]


@router.get("/{key}")
async def read_strategy(key: str, _: CurrentUser, strategies: StrategyServiceDep) -> StrategyRead:
    try:
        return StrategyRead.model_validate(strategies.describe(key))
    except UnknownStrategyError as error:
        raise StrategyNotFoundError(str(error)) from error


@router.post("/{key}/analysis")
async def analyze_strategy(
    key: str, body: AnalysisRequest, _: CurrentUser, strategies: StrategyServiceDep
) -> AnalysisRead:
    try:
        report = await strategies.analyze(key, body.parameters, body.start, body.end, body.current)
    except UnknownStrategyError as error:
        raise StrategyNotFoundError(str(error)) from error
    return AnalysisRead.of(report)
