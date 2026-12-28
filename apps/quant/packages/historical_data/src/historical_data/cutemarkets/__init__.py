"""CuteMarkets historical data plugin, not built yet.

1-minute bars free for 3 years; quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="cutemarkets",
    name="CuteMarkets",
    planned=frozenset({DataKind.CHAINS}),
)
