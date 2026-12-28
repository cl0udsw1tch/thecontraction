"""Alpaca live data plugin, not built yet.

Real-time option quotes (OPRA on the paid plan, indicative on the free one) over WebSocket.

See docs/vendors.md. To build it, add the adapter in this package and give ``PLUGIN`` a
``streams`` factory.
"""

from live_data.interface import LiveSourcePlugin

PLUGIN = LiveSourcePlugin(key="alpaca", name="Alpaca")
