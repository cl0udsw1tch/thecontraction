from collections import defaultdict, deque
from collections.abc import Sequence
from datetime import date, datetime
from typing import Any, Final

from backtests.modules.backtesters.types import BacktestResult, BacktestSpec, EquityPoint
from core.market import ChainSnapshot, OptionChain, OptionQuote
from core.orders import ComboOrder, Leg, Trade
from portable.strategies import Strategy, Universe
from portable.strategies.plugin import discover_strategies

from .context import StepContext
from .execution import ExecutionModel, Side
from .margin import collateral, intrinsic
from .portfolio import CONTRACT_MULTIPLIER, CloseReason, Portfolio
from .statistics import compute_statistics

_LOG_LIMIT: Final = 1_000


class BacktestSimulation:
    """Replays option chain snapshots through one strategy and accounts for every fill.

    The simulation is synchronous and vendor-agnostic: it never fetches data. Whoever
    drives it feeds ``ChainSnapshot``s in time order through ``step``. Each step:

    1. restricts the chain to the strategy's universe (keeping held contracts),
    2. settles any trade the strategy failed to close before its expiry passed,
    3. runs the strategy, which places orders on a ``StepContext``,
    4. fills its closes, then its opens, through the ``ExecutionModel``,
    5. marks open trades to market and records the day's equity.

    Orders fill against the same snapshot that triggered them, at the fill model's
    price; with the default ``CrossSpread`` that is the quoted bid or ask. An entry
    is skipped unless cash covers its cost plus collateral for every open trade
    (see ``margin.collateral``), so short legs are always cash-covered.
    """

    def __init__(self, spec: BacktestSpec, execution: ExecutionModel) -> None:
        strategy_type = discover_strategies()[spec.strategy_key]
        self._strategy: Strategy[Any] = strategy_type(spec.parameters)
        self._universe = self._strategy.universe()
        self._spec = spec
        self._execution = execution
        self._portfolio = Portfolio(float(spec.initial_cash))
        self._daily_equity: dict[date, EquityPoint] = {}
        self._previous_chain: OptionChain | None = None
        self._now: datetime | None = None
        self._started = False
        self._logs: deque[str] = deque(maxlen=_LOG_LIMIT)

    @property
    def universe(self) -> Universe:
        return self._universe

    @property
    def progress(self) -> float:
        if self._now is None:
            return 0.0
        total = (self._spec.end - self._spec.start).days
        elapsed = (self._now.date() - self._spec.start).days
        return min(max(elapsed / total, 0.0), 1.0) if total > 0 else 1.0

    @property
    def logs(self) -> Sequence[str]:
        return tuple(self._logs)

    def step(self, snapshot: ChainSnapshot) -> None:
        if self._now is not None and snapshot.time <= self._now:
            raise ValueError("Snapshots must arrive in strictly increasing time order")
        self._now = snapshot.time
        chain = self._restrict_to_universe(snapshot.chain, snapshot.time.date())
        self._settle_expired(chain, snapshot.time)

        context = StepContext(snapshot.time, chain, self._portfolio.open_trades, self._log)
        if not self._started:
            self._strategy.on_start(context)
            self._started = True
        self._strategy.on_data(context)
        for trade in context.closes:
            self._close(trade, chain, snapshot.time)
        for order in context.opens:
            self._open(order, chain, snapshot.time)

        self._portfolio.mark(chain)
        # Statistics use daily returns, so keep only each day's last equity reading.
        self._daily_equity[snapshot.time.date()] = EquityPoint(
            snapshot.time, self._portfolio.equity
        )
        self._previous_chain = chain

    def result(self) -> BacktestResult:
        """Results so far. Trades still open are valued at their last mark."""
        curve = tuple(self._daily_equity[day] for day in sorted(self._daily_equity))
        return BacktestResult(
            statistics=compute_statistics(
                curve, self._portfolio.closed_trades, self._portfolio.order_count
            ),
            equity_curve=curve,
            fills=tuple(self._portfolio.fills),
        )

    def _open(self, order: ComboOrder, chain: OptionChain, time: datetime) -> None:
        prices = self._fill_prices(order.legs, chain, closing=False)
        if prices is None:
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, a leg has no quote")
            return
        reserve = collateral(order)
        if reserve is None:
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, unbounded risk isn't supported")
            return
        commission = self._execution.commission(order.legs, order.quantity)
        entry_cost = sum(leg.ratio * p for leg, p in zip(order.legs, prices, strict=True))
        if not self._portfolio.can_open(
            entry_cost * order.quantity * CONTRACT_MULTIPLIER + commission, reserve
        ):
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, insufficient buying power")
            return
        self._portfolio.open(order, prices, commission, reserve, time)

    def _close(self, trade: Trade, chain: OptionChain, time: datetime) -> None:
        prices = self._fill_prices(trade.order.legs, chain, closing=True)
        if prices is None:
            # The trade stays open, so the strategy's exit rule retries next step.
            self._log(f"{time:%Y-%m-%d %H:%M}: exit of trade {trade.id} deferred, no quote")
            return
        commission = self._execution.commission(trade.order.legs, trade.order.quantity)
        self._portfolio.close(trade, prices, commission, time, CloseReason.SIGNAL)

    def _settle_expired(self, chain: OptionChain, time: datetime) -> None:
        """Settle trades whose expiry passed without the strategy closing them.

        Algorithms always close on expiry day (see ``Strategy.on_data``), so this
        only happens when quotes were missing then. Options are never exercised:
        expired long legs lapse worthless, and expired short legs are assigned at
        intrinsic value against the last underlying price seen on or before expiry,
        because a counterparty's exercise can't be declined. The assigned shares are
        treated as immediately closed at that price. Legs that haven't expired close
        at market, or at intrinsic value when unquoted.
        """
        today = time.date()
        reference_chain = self._previous_chain or chain
        for trade in self._portfolio.open_trades:
            if trade.order.nearest_expiry >= today:
                continue
            self._log(
                f"{time:%Y-%m-%d %H:%M}: trade {trade.id} was not closed before expiry "
                "(no quotes); settled without exercising"
            )
            prices: list[float] = []
            market_legs: list[Leg] = []
            for leg in trade.order.legs:
                if leg.contract.expiry < today:
                    assigned = leg.ratio < 0
                    settled = intrinsic(leg.contract, reference_chain.underlying_price)
                    prices.append(settled if assigned else 0.0)
                    continue
                quote = chain.quote(leg.contract)
                if quote is None:
                    prices.append(intrinsic(leg.contract, chain.underlying_price))
                else:
                    prices.append(self._execution.fill.price(quote, Side.of(-leg.ratio)))
                    market_legs.append(leg)
            commission = self._execution.commission(market_legs, trade.order.quantity)
            self._portfolio.close(trade, prices, commission, time, CloseReason.UNCLOSED_AT_EXPIRY)

    def _fill_prices(
        self, legs: Sequence[Leg], chain: OptionChain, *, closing: bool
    ) -> list[float] | None:
        prices: list[float] = []
        for leg in legs:
            quote = chain.quote(leg.contract)
            if quote is None:
                return None
            signed_quantity = -leg.ratio if closing else leg.ratio
            prices.append(self._execution.fill.price(quote, Side.of(signed_quantity)))
        return prices

    def _restrict_to_universe(self, chain: OptionChain, today: date) -> OptionChain:
        """Limit the chain to the strategy's universe, as a live data subscription would.

        Contracts the portfolio holds are always kept, even once they drift out of the
        universe's DTE range or strike window, so they can still be marked and closed.
        """
        held = {leg.contract for trade in self._portfolio.open_trades for leg in trade.order.legs}
        universe = self._universe
        by_expiry: defaultdict[date, list[OptionQuote]] = defaultdict(list)
        for quote in chain.quotes:
            if universe.min_dte <= (quote.contract.expiry - today).days <= universe.max_dte:
                by_expiry[quote.contract.expiry].append(quote)
        selected = {
            quote.contract
            for quotes in by_expiry.values()
            for quote in _strike_window(quotes, chain.underlying_price, universe.strikes_each_side)
        }
        quotes = tuple(q for q in chain.quotes if q.contract in selected or q.contract in held)
        return OptionChain(chain.underlying, chain.underlying_price, quotes)

    def _log(self, message: str) -> None:
        self._logs.append(message)


def _strike_window(
    quotes: Sequence[OptionQuote], underlying_price: float, strikes_each_side: int
) -> list[OptionQuote]:
    """Quotes whose strike is among the ``strikes_each_side`` listed strikes either side
    of the one nearest the underlying price."""
    strikes = sorted({quote.contract.strike for quote in quotes})
    if not strikes:
        return []
    center = min(range(len(strikes)), key=lambda i: abs(strikes[i] - underlying_price))
    low = strikes[max(center - strikes_each_side, 0)]
    high = strikes[min(center + strikes_each_side, len(strikes) - 1)]
    return [quote for quote in quotes if low <= quote.contract.strike <= high]
