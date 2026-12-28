"""ThetaData historical data plugin, not built yet.

Historical options data; tick NBBO quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with a ``chains`` factory on ``PLUGIN``.
"""

from historical_data.interface import HistoricalSourcePlugin
from historical_data.types import DataKind

PLUGIN = HistoricalSourcePlugin(
    key="thetadata",
    name="ThetaData",
    planned=frozenset({DataKind.CHAINS}),
)
