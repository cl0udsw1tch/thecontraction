"""tastytrade vendor plugin, not built yet.

Cert sandbox that resets daily; fills at mid.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="tastytrade",
    name="tastytrade",
    planned=frozenset({Capability.PAPER_TRADING}),
)
