from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query, status

from modules.users.dependencies import CurrentUser

from .dependencies import PaperTradingServiceDep
from .models import PaperTradingSessionId
from .schemas import PaperTradingSessionCreate, PaperTradingSessionRead

router = APIRouter(prefix="/paper-trading/sessions", tags=["paper trading"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_session(
    body: PaperTradingSessionCreate,
    user: CurrentUser,
    paper_trading: PaperTradingServiceDep,
    background: BackgroundTasks,
) -> PaperTradingSessionRead:
    trading_session = await paper_trading.create(body, created_by=user.id)
    background.add_task(paper_trading.deploy, trading_session.id)
    return PaperTradingSessionRead.model_validate(trading_session)


@router.get("")
async def list_sessions(
    _: CurrentUser,
    paper_trading: PaperTradingServiceDep,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[PaperTradingSessionRead]:
    sessions = await paper_trading.recent(limit, offset)
    return [PaperTradingSessionRead.model_validate(s) for s in sessions]


@router.get("/{session_id}")
async def read_session(
    session_id: PaperTradingSessionId, _: CurrentUser, paper_trading: PaperTradingServiceDep
) -> PaperTradingSessionRead:
    return PaperTradingSessionRead.model_validate(await paper_trading.get(session_id))


@router.post("/{session_id}/stop")
async def stop_session(
    session_id: PaperTradingSessionId, _: CurrentUser, paper_trading: PaperTradingServiceDep
) -> PaperTradingSessionRead:
    return PaperTradingSessionRead.model_validate(await paper_trading.stop(session_id))
