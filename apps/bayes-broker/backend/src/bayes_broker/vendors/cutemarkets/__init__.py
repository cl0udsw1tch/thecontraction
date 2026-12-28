"""CuteMarkets vendor plugin, not built yet.

1-minute bars free for 3 years; quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="cutemarkets",
    name="CuteMarkets",
    planned=frozenset({Capability.MARKET_DATA}),
)
