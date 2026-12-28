"""Databento data source plugin, not built yet.

OPRA historical data; 1-second consolidated quotes, pay per GB.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from modules.data_sources.interface import DataSourcePlugin
from modules.data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="databento",
    name="Databento",
    planned=frozenset({DataKind.CHAINS}),
)
