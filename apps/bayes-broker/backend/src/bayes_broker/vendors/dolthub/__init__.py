"""DoltHub vendor plugin, not built yet.

Free daily option chains since 2019, sparse strikes.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="dolthub",
    name="DoltHub",
    planned=frozenset({Capability.MARKET_DATA}),
)
