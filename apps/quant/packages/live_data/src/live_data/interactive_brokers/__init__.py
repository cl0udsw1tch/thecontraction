"""Interactive Brokers live data plugin, not built yet.

Option market data through TWS or IB Gateway; needs a funded live account and data subscriptions.

See docs/vendors.md. To build it, add the adapter in this package and give ``PLUGIN`` a
``streams`` factory.
"""

from live_data.interface import LiveSourcePlugin

PLUGIN = LiveSourcePlugin(key="interactive_brokers", name="Interactive Brokers")
