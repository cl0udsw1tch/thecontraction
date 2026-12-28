"""Massive vendor plugin, not built yet.

Formerly Polygon.io; minute bars free, quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="massive",
    name="Massive",
    planned=frozenset({Capability.MARKET_DATA}),
)
