"""Databento vendor plugin, not built yet.

OPRA historical data; 1-second consolidated quotes, pay per GB.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="databento",
    name="Databento",
    planned=frozenset({Capability.MARKET_DATA}),
)
