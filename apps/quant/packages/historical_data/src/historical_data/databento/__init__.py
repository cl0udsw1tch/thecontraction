"""Databento historical data plugin, not built yet.

OPRA historical data; 1-second consolidated quotes, pay per GB.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="databento",
    name="Databento",
    planned=frozenset({DataKind.CHAINS}),
)
