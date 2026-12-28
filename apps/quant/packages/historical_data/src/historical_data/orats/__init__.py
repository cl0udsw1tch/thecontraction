"""ORATS historical data plugin, not built yet.

Smoothed IV surfaces; daily data since 2007, 1-minute since 2020.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="orats",
    name="ORATS",
    planned=frozenset({DataKind.CHAINS}),
)
