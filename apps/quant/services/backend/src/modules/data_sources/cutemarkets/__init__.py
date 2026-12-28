"""CuteMarkets data source plugin, not built yet.

1-minute bars free for 3 years; quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from modules.data_sources.interface import DataSourcePlugin
from modules.data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="cutemarkets",
    name="CuteMarkets",
    planned=frozenset({DataKind.CHAINS}),
)
