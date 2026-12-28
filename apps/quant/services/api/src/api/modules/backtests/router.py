from typing import Annotated

from fastapi import APIRouter, Query, status

from api.modules.users.dependencies import CurrentUser
from backtest_runs.models import BacktestRunId

from .dependencies import BacktestServiceDep
from .schemas import BacktestCreate, BacktestRunDetailRead, BacktestRunRead

router = APIRouter(prefix="/backtests", tags=["backtests"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_backtest(
    body: BacktestCreate,
    user: CurrentUser,
    backtests: BacktestServiceDep,
) -> BacktestRunRead:
    """Queue a run; a backtests worker claims and executes it. Poll it for status."""
    return BacktestRunRead.model_validate(await backtests.create(body, created_by=user.id))


@router.get("")
async def list_backtests(
    _: CurrentUser,
    backtests: BacktestServiceDep,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[BacktestRunRead]:
    return [BacktestRunRead.model_validate(run) for run in await backtests.recent(limit, offset)]


@router.get("/{run_id}")
async def read_backtest(
    run_id: BacktestRunId, _: CurrentUser, backtests: BacktestServiceDep
) -> BacktestRunDetailRead:
    return BacktestRunDetailRead.model_validate(await backtests.get(run_id))
