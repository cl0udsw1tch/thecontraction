"""Risk limits for live trading, enforced as the trading engine's guard."""

from dataclasses import dataclass

from market_types.orders import ComboOrder
from trading_engine import Guard, Portfolio


@dataclass(frozen=True, slots=True, kw_only=True)
class RiskLimits:
    max_order_quantity: int  # Combos in one order.
    max_open_trades: int
    max_collateral_fraction: float  # Of the starting cash, tied up by open trades.
    max_loss_fraction: float  # Equity falling this far below the starting cash halts trading.

    def __post_init__(self) -> None:
        if self.max_order_quantity < 1 or self.max_open_trades < 1:
            raise ValueError("Order quantity and open trade limits must be at least 1")
        if not 0 < self.max_collateral_fraction <= 1:
            raise ValueError("max_collateral_fraction must be in (0, 1]")
        if not 0 < self.max_loss_fraction <= 1:
            raise ValueError("max_loss_fraction must be in (0, 1]")


class RiskGuard(Guard):
    """Refuses an entry that would break a limit; halts trading at the loss limit.
    Exits are never refused: closing a trade only reduces risk."""

    def __init__(self, limits: RiskLimits, starting_cash: float) -> None:
        self._limits = limits
        self._starting_cash = starting_cash

    def check_open(self, order: ComboOrder, collateral: float, portfolio: Portfolio) -> str | None:
        limits = self._limits
        if order.quantity > limits.max_order_quantity:
            return f"order of {order.quantity} exceeds the limit of {limits.max_order_quantity}"
        if len(portfolio.open_trades) >= limits.max_open_trades:
            return f"{limits.max_open_trades} trades are already open (the limit)"
        committed = portfolio.committed_collateral + collateral
        allowed = limits.max_collateral_fraction * self._starting_cash
        if committed > allowed:
            return f"collateral {committed:,.2f} would exceed the limit of {allowed:,.2f}"
        return None

    def check_halt(self, portfolio: Portfolio) -> str | None:
        floor = self._starting_cash * (1 - self._limits.max_loss_fraction)
        if portfolio.equity < floor:
            return (
                f"loss limit reached: equity {portfolio.equity:,.2f} is below {floor:,.2f} "
                f"({100 * self._limits.max_loss_fraction:g}% under the starting cash)"
            )
        return None
