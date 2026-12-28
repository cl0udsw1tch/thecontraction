from datetime import date, datetime

from pydantic import BaseModel

from bayes_broker.algorithms.market import ContractObservation, OptionContract, OptionRight
from bayes_broker.vendors.types import ContractListing, PriceBar

from .service import MarketSource


class CoverageRead(BaseModel):
    underlyings: list[str] | None  # None: any ticker.
    start: date | None
    end: date | None
    interval_seconds: float
    quotes: bool
    greeks: bool


class MarketSourceRead(BaseModel):
    key: str
    name: str
    coverage: CoverageRead

    @classmethod
    def of(cls, source: MarketSource) -> "MarketSourceRead":
        c = source.coverage
        return cls(
            key=source.key,
            name=source.name,
            coverage=CoverageRead(
                underlyings=sorted(c.underlyings) if c.underlyings is not None else None,
                start=c.start,
                end=c.end,
                interval_seconds=c.interval.total_seconds(),
                quotes=c.quotes,
                greeks=c.greeks,
            ),
        )


class PriceBarRead(BaseModel):
    time: datetime
    open: float
    high: float
    low: float
    close: float
    volume: float | None

    @classmethod
    def of(cls, bar: PriceBar) -> "PriceBarRead":
        return cls(
            time=bar.time,
            open=bar.open,
            high=bar.high,
            low=bar.low,
            close=bar.close,
            volume=bar.volume,
        )


class ContractRead(BaseModel):
    symbol: str
    underlying: str
    expiry: date
    strike: float
    right: OptionRight

    @classmethod
    def of(cls, contract: OptionContract) -> "ContractRead":
        return cls(
            symbol=contract.symbol,
            underlying=contract.underlying,
            expiry=contract.expiry,
            strike=contract.strike,
            right=contract.right,
        )


class ContractListingRead(BaseModel):
    contract: ContractRead
    bid: float
    ask: float
    implied_volatility: float | None
    delta: float | None

    @classmethod
    def of(cls, listing: ContractListing) -> "ContractListingRead":
        return cls(
            contract=ContractRead.of(listing.contract),
            bid=listing.bid,
            ask=listing.ask,
            implied_volatility=listing.implied_volatility,
            delta=listing.delta,
        )


class ContractObservationRead(BaseModel):
    time: datetime
    bid: float
    ask: float
    mid: float
    underlying_price: float | None
    implied_volatility: float | None
    delta: float | None
    gamma: float | None
    theta: float | None
    vega: float | None

    @classmethod
    def of(cls, observation: ContractObservation) -> "ContractObservationRead":
        greeks = observation.greeks
        return cls(
            time=observation.time,
            bid=observation.bid,
            ask=observation.ask,
            mid=observation.mid,
            underlying_price=observation.underlying_price,
            implied_volatility=observation.implied_volatility,
            delta=greeks.delta if greeks else None,
            gamma=greeks.gamma if greeks else None,
            theta=greeks.theta if greeks else None,
            vega=greeks.vega if greeks else None,
        )


class ContractHistoryRead(BaseModel):
    contract: ContractRead
    observations: list[ContractObservationRead]
