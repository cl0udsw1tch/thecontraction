"""Alpha Vantage vendor plugin, not built yet.

Daily option chains since 2008, premium plans only.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="alpha_vantage",
    name="Alpha Vantage",
    planned=frozenset({Capability.MARKET_DATA}),
)
