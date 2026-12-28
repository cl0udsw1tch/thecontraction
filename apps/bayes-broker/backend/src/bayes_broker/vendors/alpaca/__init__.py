"""Alpaca vendor plugin, not built yet.

Free paper-only accounts with multi-leg options orders.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="alpaca",
    name="Alpaca",
    planned=frozenset({Capability.PAPER_TRADING}),
)
