"""Alpha Vantage historical data plugin, not built yet.

Daily option chains since 2008, premium plans only.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="alpha_vantage",
    name="Alpha Vantage",
    planned=frozenset({DataKind.CHAINS}),
)
