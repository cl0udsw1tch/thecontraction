"""ORATS vendor plugin, not built yet.

Smoothed IV surfaces; daily data since 2007, 1-minute since 2020.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="orats",
    name="ORATS",
    planned=frozenset({Capability.MARKET_DATA}),
)
