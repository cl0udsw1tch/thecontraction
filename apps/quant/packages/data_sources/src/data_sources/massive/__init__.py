"""Massive data source plugin, not built yet.

Formerly Polygon.io; minute bars free, quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from data_sources.interface import DataSourcePlugin
from data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="massive",
    name="Massive",
    planned=frozenset({DataKind.CHAINS}),
)
