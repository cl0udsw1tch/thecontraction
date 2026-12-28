"""Databento live data plugin, not built yet.

OPRA live data over its Live API: consolidated quotes, pay per use.

See docs/vendors.md. To build it, add the adapter in this package and give ``PLUGIN`` a
``streams`` factory.
"""

from live_data.interface import LiveSourcePlugin

PLUGIN = LiveSourcePlugin(key="databento", name="Databento")
