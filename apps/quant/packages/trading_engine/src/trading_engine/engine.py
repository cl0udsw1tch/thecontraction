from collections import defaultdict, deque
from collections.abc import Sequence
from datetime import date, datetime
from typing import Any, Final

from market_types.json_types import JsonObject, JsonValue
from market_types.market import ChainSnapshot, OptionChain, OptionQuote
from market_types.orders import ComboOrder, Trade
from strategies import Strategy, Universe

from .context import StepContext
from .guard import Guard
from .margin import collateral, intrinsic
from .portfolio import CONTRACT_MULTIPLIER, CloseReason, Portfolio
from .state import VERSION, CorruptStateError, array, decode_equity, encode_equity, obj, text
from .statistics import compute_statistics
from .types import EquityPoint, TradingResult
from .venue import OrderTicket, Venue

_LOG_LIMIT: Final = 1_000


class TradingEngine:
    """Runs one strategy over option chain snapshots and accounts for every fill.

    The loop never fetches data: whoever drives it (the backtests simulator, the trading
    engine) feeds ``ChainSnapshot``s in time order through ``step``. Each step:

    1. restricts the chain to the strategy's universe (keeping held contracts),
    2. settles any trade the strategy failed to close before its expiry passed,
    3. runs the strategy, which places orders on a ``StepContext``,
    4. executes its closes, then its opens, at the ``Venue``,
    5. marks open trades to market and records the day's equity.

    With a ``SimulatedVenue``, orders fill against the same snapshot that triggered
    them at the execution model's price; with the default ``CrossSpread`` that is the
    quoted bid or ask. An entry is skipped unless cash covers its estimated cost plus
    collateral for every open trade (see ``margin.collateral``), so short legs are
    always cash-covered.
    """

    def __init__(
        self,
        strategy: Strategy[Any],
        initial_cash: float,
        venue: Venue,
        *,
        window: tuple[date, date] | None = None,
        order_prefix: str = "",
        guard: Guard | None = None,
    ) -> None:
        """``window`` (first and last day) lets ``progress`` report how far a replay is;
        ``order_prefix`` makes order ids unique beyond this loop (e.g. a trading job id);
        ``guard`` vetoes entries and can halt trading (live trading's safeguards)."""
        self._strategy = strategy
        self._universe = strategy.universe()
        self._venue = venue
        self._window = window
        self._order_prefix = order_prefix
        self._guard = guard
        self._halted: str | None = None
        self._portfolio = Portfolio(float(initial_cash))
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
        """How far through ``window`` the last step was; 0 without a window."""
        if self._now is None or self._window is None:
            return 0.0
        start, end = self._window
        total = (end - start).days
        elapsed = (self._now.date() - start).days
        return min(max(elapsed / total, 0.0), 1.0) if total > 0 else 1.0

    @property
    def portfolio(self) -> Portfolio:
        return self._portfolio

    @property
    def logs(self) -> Sequence[str]:
        return tuple(self._logs)

    @property
    def halt_reason(self) -> str | None:
        """Why trading was halted, or ``None``. A halted engine sends no new entries; the
        strategy's exits and ``flatten`` still go through."""
        return self._halted

    def halt(self, reason: str) -> None:
        if self._halted is None:
            self._halted = reason
            self._log(f"Trading halted: {reason}")

    def state(self) -> JsonObject:
        """The books as JSON, for ``restore`` after a restart."""
        curve: list[JsonValue] = [
            encode_equity(self._daily_equity[day]) for day in sorted(self._daily_equity)
        ]
        return {
            "version": VERSION,
            "portfolio": self._portfolio.state(),
            "daily_equity": curve,
            "now": None if self._now is None else self._now.isoformat(),
        }

    def restore(self, state: JsonObject) -> None:
        """Continue from ``state`` (see ``state``). Call before the first ``step``."""
        if self._now is not None or self._started:
            raise RuntimeError("Restore before the first step")
        if state.get("version") != VERSION:
            raise CorruptStateError(f"Unsupported state version {state.get('version')!r}")
        self._portfolio = Portfolio.from_state(obj(state["portfolio"]))
        points = [decode_equity(point) for point in array(state["daily_equity"])]
        self._daily_equity = {point.time.date(): point for point in points}
        now = state["now"]
        self._now = None if now is None else datetime.fromisoformat(text(now))

    async def flatten(self) -> int:
        """Try to close every open trade at the last chain seen; how many remain open
        (a trade without quotes can't be closed)."""
        if self._previous_chain is not None and self._now is not None:
            for trade in self._portfolio.open_trades:
                await self._close(trade, self._previous_chain, self._now)
        return len(self._portfolio.open_trades)

    async def step(self, snapshot: ChainSnapshot) -> None:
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
            await self._close(trade, chain, snapshot.time)
        for order in context.opens:
            await self._open(order, chain, snapshot.time)

        self._portfolio.mark(chain)
        if self._guard is not None and self._halted is None:
            reason = self._guard.check_halt(self._portfolio)
            if reason is not None:
                self.halt(reason)
        # Statistics use daily returns, so keep only each day's last equity reading.
        self._daily_equity[snapshot.time.date()] = EquityPoint(
            snapshot.time, self._portfolio.equity
        )
        self._previous_chain = chain

    def result(self) -> TradingResult:
        """Results so far. Trades still open are valued at their last mark."""
        curve = tuple(self._daily_equity[day] for day in sorted(self._daily_equity))
        return TradingResult(
            statistics=compute_statistics(
                curve, self._portfolio.closed_trades, self._portfolio.order_count
            ),
            equity_curve=curve,
            fills=tuple(self._portfolio.fills),
        )

    async def _open(self, order: ComboOrder, chain: OptionChain, time: datetime) -> None:
        if self._halted is not None:
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, trading halted")
            return
        estimate = self._venue.estimate(order.legs, order.quantity, chain, closing=False)
        if estimate is None:
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, a leg has no quote")
            return
        reserve = collateral(order)
        if reserve is None:
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, unbounded risk isn't supported")
            return
        entry_cost = sum(leg.ratio * p for leg, p in zip(order.legs, estimate.prices, strict=True))
        if self._guard is not None:
            refusal = self._guard.check_open(order, reserve, self._portfolio)
            if refusal is not None:
                self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, {refusal}")
                return
        if not self._portfolio.can_open(
            entry_cost * order.quantity * CONTRACT_MULTIPLIER + estimate.commission, reserve
        ):
            self._log(f"{time:%Y-%m-%d %H:%M}: entry skipped, insufficient buying power")
            return
        ticket = self._ticket(self._portfolio.next_trade_id, "open", order, time, closing=False)
        execution = await self._venue.execute(ticket, chain)
        if execution is None:
            self._log(f"{time:%Y-%m-%d %H:%M}: entry not filled ({ticket.order_id})")
            return
        self._portfolio.open(order, execution.prices, execution.commission, reserve, time)

    async def _close(self, trade: Trade, chain: OptionChain, time: datetime) -> None:
        if (
            self._venue.estimate(trade.order.legs, trade.order.quantity, chain, closing=True)
            is None
        ):
            # The trade stays open, so the strategy's exit rule retries next step.
            self._log(f"{time:%Y-%m-%d %H:%M}: exit of trade {trade.id} deferred, no quote")
            return
        ticket = self._ticket(trade.id, "close", trade.order, time, closing=True)
        execution = await self._venue.execute(ticket, chain)
        if execution is None:
            self._log(f"{time:%Y-%m-%d %H:%M}: exit of trade {trade.id} not filled, retrying")
            return
        self._portfolio.close(
            trade, execution.prices, execution.commission, time, CloseReason.SIGNAL
        )

    def _ticket(
        self, trade_id: str, side: str, order: ComboOrder, time: datetime, *, closing: bool
    ) -> OrderTicket:
        return OrderTicket(
            order_id=f"{self._order_prefix}{trade_id}-{side}",
            legs=tuple(order.legs),
            quantity=order.quantity,
            closing=closing,
            time=time,
        )

    def _settle_expired(self, chain: OptionChain, time: datetime) -> None:
        """Settle trades whose expiry passed without the strategy closing them.

        Strategies always close on expiry day (see ``Strategy.on_data``), so this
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
            quantity = trade.order.quantity
            prices: list[float] = []
            market_legs = []
            for leg in trade.order.legs:
                if leg.contract.expiry < today:
                    assigned = leg.ratio < 0
                    settled = intrinsic(leg.contract, reference_chain.underlying_price)
                    prices.append(settled if assigned else 0.0)
                    continue
                at_market = self._venue.estimate([leg], quantity, chain, closing=True)
                if at_market is None:
                    prices.append(intrinsic(leg.contract, chain.underlying_price))
                else:
                    prices.append(at_market.prices[0])
                    market_legs.append(leg)
            market = self._venue.estimate(market_legs, quantity, chain, closing=True)
            commission = market.commission if market is not None else 0.0
            self._portfolio.close(trade, prices, commission, time, CloseReason.UNCLOSED_AT_EXPIRY)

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
