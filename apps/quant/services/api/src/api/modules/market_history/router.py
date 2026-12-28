from datetime import date

from fastapi import APIRouter

from api.modules.users.dependencies import CurrentUser

from .dependencies import MarketHistoryServiceDep
from .schemas import (
    ContractHistoryRead,
    ContractListingRead,
    ContractObservationRead,
    ContractRead,
    MarketSourceRead,
    PriceBarRead,
)

router = APIRouter(prefix="/market-history", tags=["market history"])


@router.get("/sources")
async def list_sources(_: CurrentUser, market: MarketHistoryServiceDep) -> list[MarketSourceRead]:
    return [MarketSourceRead.of(source) for source in market.sources()]


@router.get("/{source}/tickers/{ticker}/bars")
async def read_bars(
    source: str,
    ticker: str,
    start: date,
    end: date,
    _: CurrentUser,
    market: MarketHistoryServiceDep,
) -> list[PriceBarRead]:
    return [PriceBarRead.of(bar) for bar in await market.bars(source, ticker, start, end)]


@router.get("/{source}/tickers/{ticker}/contracts")
async def list_contracts(
    source: str, ticker: str, as_of: date, _: CurrentUser, market: MarketHistoryServiceDep
) -> list[ContractListingRead]:
    return [ContractListingRead.of(c) for c in await market.contracts(source, ticker, as_of)]


@router.get("/{source}/contracts/{symbol}/history")
async def read_contract_history(
    source: str,
    symbol: str,
    start: date,
    end: date,
    _: CurrentUser,
    market: MarketHistoryServiceDep,
) -> ContractHistoryRead:
    contract, observations = await market.contract_history(source, symbol, start, end)
    return ContractHistoryRead(
        contract=ContractRead.of(contract),
        observations=[ContractObservationRead.of(o) for o in observations],
    )
