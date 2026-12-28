"""Tradier vendor plugin, not built yet.

Sandbox with 15-minute delayed fills.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="tradier",
    name="Tradier",
    planned=frozenset({Capability.PAPER_TRADING}),
)
