"""Historical series from the options-dataset-hist Parquet files (see ``feed.py`` for layout)."""

import asyncio
from collections.abc import Mapping, Sequence
from datetime import UTC, date, datetime, time
from typing import Any, Final, override
from zoneinfo import ZoneInfo

import duckdb

from bayes_broker.algorithms.market import ContractObservation, Greeks, OptionContract, OptionRight
from bayes_broker.storage.interface import ObjectStore
from bayes_broker.vendors.interface import HistorySource
from bayes_broker.vendors.types import (
    ContractListing,
    Coverage,
    PriceBar,
)

from .feed import COVERAGE

_PREFIX: Final = "options-dataset-hist"
_NEW_YORK: Final = ZoneInfo("America/New_York")
_CLOSE: Final = time(16)


class OptionsDatasetHistory(HistorySource):
    def __init__(self, store: ObjectStore) -> None:
        self._store = store

    @property
    @override
    def coverage(self) -> Coverage:
        return COVERAGE

    @override
    async def underlying_bars(self, ticker: str, start: date, end: date) -> Sequence[PriceBar]:
        rows = await self._query(
            """
            SELECT date, open, high, low, close, volume FROM read_parquet($underlying)
            WHERE date BETWEEN $start AND $end ORDER BY date
            """,
            {
                "underlying": self._underlying(ticker),
                "start": start.isoformat(),
                "end": end.isoformat(),
            },
        )
        return [PriceBar(_at_close(r[0]), r[1], r[2], r[3], r[4], r[5]) for r in rows]

    @override
    async def option_contracts(self, ticker: str, as_of: date) -> Sequence[ContractListing]:
        files = self._option_files(ticker, date(as_of.year - 1, 1, 1), as_of)
        if not files:
            return []
        rows = await self._query(
            """
            WITH day AS (SELECT max(date) AS d FROM read_parquet($files) WHERE date <= $as_of)
            SELECT o.expiration, o.strike, o.type, o.bid, o.ask, o.implied_volatility, o.delta
            FROM read_parquet($files) AS o, day
            WHERE o.date = day.d AND o.expiration >= o.date
            ORDER BY o.expiration, o.strike, o.type
            """,
            {"files": files, "as_of": as_of.isoformat()},
        )
        return [
            ContractListing(
                OptionContract(ticker, date.fromisoformat(r[0]), r[1], OptionRight(r[2])),
                bid=r[3],
                ask=r[4],
                implied_volatility=r[5],
                delta=r[6],
            )
            for r in rows
        ]

    @override
    async def contract_history(
        self, contract: OptionContract, start: date, end: date
    ) -> Sequence[ContractObservation]:
        files = self._option_files(contract.underlying, start, min(end, contract.expiry))
        if not files:
            return []
        rows = await self._query(
            """
            SELECT o.date, o.bid, o.ask, u.close, o.implied_volatility,
                   o.delta, o.gamma, o.theta, o.vega
            FROM read_parquet($files) AS o
            JOIN read_parquet($underlying) AS u ON u.date = o.date
            WHERE o.contract_id = $symbol AND o.date BETWEEN $start AND $end
            ORDER BY o.date
            """,
            {
                "files": files,
                "underlying": self._underlying(contract.underlying),
                "symbol": contract.symbol,
                "start": start.isoformat(),
                "end": end.isoformat(),
            },
        )
        return [
            ContractObservation(
                time=_at_close(r[0]),
                bid=r[1],
                ask=r[2],
                underlying_price=r[3],
                implied_volatility=r[4],
                greeks=Greeks(r[5], r[6], r[7], r[8]) if None not in r[5:9] else None,
            )
            for r in rows
        ]

    def _underlying(self, ticker: str) -> str:
        return self._store.location(f"{_PREFIX}/{ticker.lower()}/underlying_prices.parquet")

    def _option_files(self, ticker: str, start: date, end: date) -> list[str]:
        """Yearly option files overlapping [start, end] that have been loaded."""
        first = max(start, COVERAGE.start or start).year
        last = min(end, COVERAGE.end or end).year
        loaded = COVERAGE.underlyings is None or ticker.upper() in COVERAGE.underlyings
        if not loaded or first > last:
            return []
        return [
            self._store.location(f"{_PREFIX}/{ticker.lower()}/options_{year}.parquet")
            for year in range(first, last + 1)
        ]

    async def _query(self, sql: str, parameters: Mapping[str, Any]) -> list[tuple[Any, ...]]:
        # One thread per query owns its connection end to end, since DuckDB
        # connections aren't thread-safe.
        return await asyncio.to_thread(_run, self._store, sql, parameters)


def _run(store: ObjectStore, sql: str, parameters: Mapping[str, Any]) -> list[tuple[Any, ...]]:
    connection = duckdb.connect()
    try:
        store.configure(connection)
        return connection.execute(sql, dict(parameters)).fetchall()
    finally:
        connection.close()


def _at_close(day: str) -> datetime:
    return datetime.combine(date.fromisoformat(day), _CLOSE, _NEW_YORK).astimezone(UTC)
