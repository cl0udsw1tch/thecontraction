"""DoltHub historical data plugin, not built yet.

Free daily option chains since 2019, sparse strikes.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="dolthub",
    name="DoltHub",
    planned=frozenset({DataKind.CHAINS}),
)
