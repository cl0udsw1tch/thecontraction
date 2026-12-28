from fastapi import APIRouter

from modules.algorithm_catalog.errors import AlgorithmNotFoundError, UnknownAlgorithmError
from modules.users.dependencies import CurrentUser

from .dependencies import AnalysisServiceDep
from .schemas import AnalysisRead, AnalysisRequest

router = APIRouter(prefix="/algorithms", tags=["analysis"])


@router.post("/{key}/analysis")
async def analyze(
    key: str, body: AnalysisRequest, _: CurrentUser, analysis: AnalysisServiceDep
) -> AnalysisRead:
    try:
        report = await analysis.analyze(key, body.parameters, body.start, body.end, body.current)
    except UnknownAlgorithmError as error:
        raise AlgorithmNotFoundError(str(error)) from error
    return AnalysisRead.of(report)
