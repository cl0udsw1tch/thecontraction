"""ThetaData data source plugin, not built yet.

Historical options data; tick NBBO quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from modules.data_sources.interface import DataSourcePlugin
from modules.data_sources.types import DataKind

PLUGIN = DataSourcePlugin(
    key="thetadata",
    name="ThetaData",
    planned=frozenset({DataKind.CHAINS}),
)
