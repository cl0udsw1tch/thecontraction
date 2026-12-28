import re
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Final

from historical_data.manager import HistoricalSources
from historical_data.types import ContractListing, Coverage, PriceBar
from market_types.market import ContractObservation, OptionContract
from plugin_framework import VendorKey

from .errors import InvalidMarketRequestError

_TICKER: Final = re.compile(r"^[A-Z][A-Z0-9.]{0,9}$")


@dataclass(frozen=True, slots=True)
class MarketSource:
    key: VendorKey
    name: str
    coverage: Coverage


class MarketHistoryService:
    """Historical market data for charts, from data sources that serve history."""

    def __init__(self, historical_sources: HistoricalSources) -> None:
        self._historical_sources = historical_sources

    def sources(self) -> Sequence[MarketSource]:
        return [
            MarketSource(
                option.key, option.name, self._historical_sources.history(option.key).coverage
            )
            for option in self._historical_sources.history_options()
        ]

    async def bars(self, source: str, ticker: str, start: date, end: date) -> Sequence[PriceBar]:
        _require_range(start, end)
        history = self._historical_sources.history(VendorKey(source))
        return await history.underlying_bars(normalize_ticker(ticker), start, end)

    async def contracts(self, source: str, ticker: str, as_of: date) -> Sequence[ContractListing]:
        history = self._historical_sources.history(VendorKey(source))
        return await history.option_contracts(normalize_ticker(ticker), as_of)

    async def contract_history(
        self, source: str, symbol: str, start: date, end: date
    ) -> tuple[OptionContract, Sequence[ContractObservation]]:
        _require_range(start, end)
        contract = parse_contract(symbol)
        history = self._historical_sources.history(VendorKey(source))
        return contract, await history.contract_history(contract, start, end)


def normalize_ticker(ticker: str) -> str:
    normalized = ticker.strip().upper()
    if not _TICKER.fullmatch(normalized):
        raise InvalidMarketRequestError(f"Not a ticker symbol: {ticker!r}")
    return normalized


def parse_contract(symbol: str) -> OptionContract:
    try:
        return OptionContract.from_symbol(symbol)
    except ValueError as error:
        raise InvalidMarketRequestError(str(error)) from None


def _require_range(start: date, end: date) -> None:
    if end < start:
        raise InvalidMarketRequestError("end must not be before start")
