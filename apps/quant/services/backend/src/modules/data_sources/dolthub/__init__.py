"""DoltHub data source plugin, not built yet.

Free daily option chains since 2019, sparse strikes.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from modules.data_sources.interface import DataSourcePlugin
from modules.data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="dolthub",
    name="DoltHub",
    planned=frozenset({DataKind.CHAINS}),
)
