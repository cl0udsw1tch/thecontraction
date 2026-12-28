"""ThetaData live data plugin, not built yet.

Real-time option quotes and trades over its streaming API, on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and give ``PLUGIN`` a
``streams`` factory.
"""

from live_data.interface import LiveSourcePlugin

PLUGIN = LiveSourcePlugin(key="thetadata", name="ThetaData")
