from fastapi import APIRouter, Response, status

from bayes_broker.api.deps import HealthServiceDep

from .schemas import HealthRead

router = APIRouter(tags=["health"])


@router.get("/health")
async def read_health(health: HealthServiceDep, response: Response) -> HealthRead:
    report = await health.check()
    if not report.healthy:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return HealthRead(
        status="ok" if report.healthy else "degraded",
        database="up" if report.database else "down",
    )
