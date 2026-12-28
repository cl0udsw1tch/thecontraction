"""ORATS data source plugin, not built yet.

Smoothed IV surfaces; daily data since 2007, 1-minute since 2020.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from modules.data_sources.interface import DataSourcePlugin
from modules.data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="orats",
    name="ORATS",
    planned=frozenset({DataKind.CHAINS}),
)
