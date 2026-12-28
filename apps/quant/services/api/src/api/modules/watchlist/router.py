from fastapi import APIRouter, status

from api.modules.users.dependencies import CurrentUser

from .dependencies import WatchlistServiceDep
from .schemas import TrackedTickerRead, TrackRequest

router = APIRouter(prefix="/watchlist", tags=["watchlist"])


@router.get("")
async def list_tracked(_: CurrentUser, watchlist: WatchlistServiceDep) -> list[TrackedTickerRead]:
    return [TrackedTickerRead.model_validate(t) for t in await watchlist.all()]


@router.post("", status_code=status.HTTP_201_CREATED)
async def track(
    body: TrackRequest, user: CurrentUser, watchlist: WatchlistServiceDep
) -> TrackedTickerRead:
    return TrackedTickerRead.model_validate(await watchlist.track(body.symbol, user.id))


@router.delete("/{symbol}", status_code=status.HTTP_204_NO_CONTENT)
async def untrack(symbol: str, _: CurrentUser, watchlist: WatchlistServiceDep) -> None:
    await watchlist.untrack(symbol)
