"""ThetaData vendor plugin, not built yet.

Historical options data; tick NBBO quotes on paid plans.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="thetadata",
    name="ThetaData",
    planned=frozenset({Capability.MARKET_DATA}),
)
