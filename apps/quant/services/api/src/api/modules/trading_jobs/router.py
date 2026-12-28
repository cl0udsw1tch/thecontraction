from typing import Annotated

from fastapi import APIRouter, Query, status

from api.modules.users.dependencies import CurrentUser
from trading_jobs.models import TradingJobId

from .dependencies import TradingJobServiceDep
from .schemas import TradingJobCreate, TradingJobDetailRead, TradingJobRead

router = APIRouter(prefix="/trading-jobs", tags=["trading_jobs"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_trading_job(
    body: TradingJobCreate, user: CurrentUser, trading_jobs: TradingJobServiceDep
) -> TradingJobRead:
    """Queue a trading job; a trading worker claims and runs it. Poll it for status."""
    return TradingJobRead.model_validate(await trading_jobs.create(body, created_by=user.id))


@router.get("")
async def list_trading_jobs(
    _: CurrentUser,
    trading_jobs: TradingJobServiceDep,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[TradingJobRead]:
    found = await trading_jobs.recent(limit, offset)
    return [TradingJobRead.model_validate(d) for d in found]


@router.get("/{trading_job_id}")
async def read_trading_job(
    trading_job_id: TradingJobId, _: CurrentUser, trading_jobs: TradingJobServiceDep
) -> TradingJobDetailRead:
    return TradingJobDetailRead.model_validate(await trading_jobs.get(trading_job_id))


@router.post("/{trading_job_id}/stop", status_code=status.HTTP_202_ACCEPTED)
async def stop_trading_job(
    trading_job_id: TradingJobId, _: CurrentUser, trading_jobs: TradingJobServiceDep
) -> TradingJobRead:
    """Stop a pending trading job now, or ask the worker running it to stop."""
    return TradingJobRead.model_validate(await trading_jobs.stop(trading_job_id))
