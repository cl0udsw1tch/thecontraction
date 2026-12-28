"""Massive historical data plugin, not built yet.

Formerly Polygon.io; minute bars free, quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="massive",
    name="Massive",
    planned=frozenset({DataKind.CHAINS}),
)
