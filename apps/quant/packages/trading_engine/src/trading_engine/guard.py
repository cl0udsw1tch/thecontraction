"""Safeguards the engine consults: a veto over each new entry, and a halt on trouble."""

from typing import Protocol

from market_types.orders import ComboOrder

from .portfolio import Portfolio


class Guard(Protocol):
    def check_open(self, order: ComboOrder, collateral: float, portfolio: Portfolio) -> str | None:
        """Why this entry mustn't be sent, or ``None`` if it may. ``collateral`` is what
        the trade would tie up; ``portfolio`` is the books before it."""
        ...

    def check_halt(self, portfolio: Portfolio) -> str | None:
        """Why trading must stop now (e.g. a loss limit), or ``None``."""
        ...
