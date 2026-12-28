"""Iron condor: the single test algorithm. Portable: stdlib only, Python 3.11."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from market_types.market import OptionChain, OptionRight
from market_types.orders import ComboOrder, Leg, Trade
from strategies.interface import Strategy, StrategyContext, StrategyParameters, Universe


@dataclass(frozen=True, kw_only=True)
class IronCondorParameters(StrategyParameters):
    target_dte: int = 45
    min_dte: int = 30
    max_dte: int = 60
    short_delta: float = 0.16
    wing_width: float = 5.0
    take_profit: float = 0.5  # Fraction of the credit received.
    stop_loss: float = 2.0  # Multiple of the credit received.
    exit_dte: int = 21


class IronCondor(Strategy[IronCondorParameters]):
    """Sell a put vertical and a call vertical around the underlying.

    Exits: take profit at a fraction of the credit, stop out at a multiple of it, or
    leave ``exit_dte`` days before expiry.
    """

    key = "iron_condor"
    name = "Iron condor"
    description = (
        "Sell a put vertical and a call vertical; profits if the underlying stays in range."
    )
    parameters_type = IronCondorParameters

    def universe(self) -> Universe:
        # From 0 DTE, not min_dte: open trades age toward expiry and must stay in
        # the chain to be marked and closed. min_dte only gates new entries. The strike
        # window is wide because in high volatility a 16-delta short can sit 50+
        # strikes from the money, and its wing must still fit inside the window.
        p = self.parameters
        return Universe(p.underlying, 0, p.max_dte, strikes_each_side=100)

    def build_entry(self, context: StrategyContext, chain: OptionChain) -> ComboOrder | None:
        expiry = self._entry_expiry(context, chain)
        if expiry is None:
            return None
        puts = self._short_vertical(chain, expiry, OptionRight.PUT)
        calls = self._short_vertical(chain, expiry, OptionRight.CALL)
        if puts is None or calls is None:
            return None
        return ComboOrder((*puts, *calls))

    def should_exit(self, context: StrategyContext, chain: OptionChain, trade: Trade) -> bool:
        days_left = (trade.order.nearest_expiry - context.now.date()).days
        if days_left <= self.parameters.exit_dte:
            return True
        # Profit and stop targets are fractions of the credit, so they only apply to
        # trades actually opened for a credit.
        pnl = trade.unrealized_pnl(chain)
        credit = -trade.entry_price
        if pnl is None or credit <= 0:
            return False
        return (
            pnl >= self.parameters.take_profit * credit
            or pnl <= -self.parameters.stop_loss * credit
        )

    def _entry_expiry(self, context: StrategyContext, chain: OptionChain) -> date | None:
        today = context.now.date()
        expiry = chain.nearest_expiry(today, self.parameters.target_dte)
        if expiry is None:
            return None
        days = (expiry - today).days
        return expiry if self.parameters.min_dte <= days <= self.parameters.max_dte else None

    def _short_vertical(
        self, chain: OptionChain, expiry: date, right: OptionRight
    ) -> tuple[Leg, Leg] | None:
        """Short leg at the target delta, long wing ``wing_width`` further out of the money."""
        short = chain.closest_to_delta(expiry, right, self.parameters.short_delta)
        if short is None:
            return None
        wing = chain.further_out_of_the_money(short, self.parameters.wing_width)
        if wing is None:
            return None
        return Leg(short.contract, -1), Leg(wing.contract, 1)
