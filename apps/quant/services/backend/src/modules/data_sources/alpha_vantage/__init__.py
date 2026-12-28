"""Alpha Vantage data source plugin, not built yet.

Daily option chains since 2008, premium plans only.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from modules.data_sources.interface import DataSourcePlugin
from modules.data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="alpha_vantage",
    name="Alpha Vantage",
    planned=frozenset({DataKind.CHAINS}),
)
