from collections.abc import Callable, Sequence
from datetime import datetime
from typing import override

from bayes_broker.algorithms import AlgorithmContext
from bayes_broker.algorithms.market import OptionChain
from bayes_broker.algorithms.orders import ComboOrder, Trade


class StepContext(AlgorithmContext):
    """The algorithm's view of one simulation step.

    Orders aren't filled while the algorithm runs: they're collected here and the
    simulation fills them once ``on_data`` returns, closes before opens.
    """

    def __init__(
        self,
        now: datetime,
        chain: OptionChain,
        open_trades: Sequence[Trade],
        log: Callable[[str], None],
    ) -> None:
        self._now = now
        self._chain = chain
        self._open_trades = open_trades
        self._log = log
        self._opens: list[ComboOrder] = []
        self._closes: dict[str, Trade] = {}

    @property
    @override
    def now(self) -> datetime:
        return self._now

    @property
    def opens(self) -> Sequence[ComboOrder]:
        return tuple(self._opens)

    @property
    def closes(self) -> Sequence[Trade]:
        return tuple(self._closes.values())

    @override
    def option_chain(self, underlying: str) -> OptionChain | None:
        return self._chain if underlying == self._chain.underlying else None

    @override
    def open_trades(self) -> Sequence[Trade]:
        # Trades already marked for closing this step no longer count as open, so
        # an algorithm's position limit frees up within the same step.
        return [trade for trade in self._open_trades if trade.id not in self._closes]

    @override
    def open(self, order: ComboOrder) -> None:
        self._opens.append(order)

    @override
    def close(self, trade: Trade) -> None:
        # A close only counts if every leg can be priced now. Otherwise the trade stays
        # open, and keeps its place against the algorithm's position limit, rather than
        # freeing a slot for a new entry in the same step.
        if any(self._chain.quote(leg.contract) is None for leg in trade.order.legs):
            self._log(
                f"{self._now:%Y-%m-%d %H:%M}: can't close trade {trade.id}, a leg has no quote"
            )
            return
        self._closes.setdefault(trade.id, trade)

    @override
    def log(self, message: str) -> None:
        self._log(message)
