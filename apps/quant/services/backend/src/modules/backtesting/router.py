from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query, status

from modules.users.dependencies import CurrentUser

from .dependencies import BacktestServiceDep
from .models import BacktestRunId
from .schemas import BacktestCreate, BacktestRunDetailRead, BacktestRunRead

router = APIRouter(prefix="/backtests", tags=["backtesting"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_backtest(
    body: BacktestCreate,
    user: CurrentUser,
    backtests: BacktestServiceDep,
    background: BackgroundTasks,
) -> BacktestRunRead:
    run = await backtests.create(body, created_by=user.id)
    background.add_task(backtests.execute, run.id)
    return BacktestRunRead.model_validate(run)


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
