"""Interactive Brokers vendor plugin, not built yet.

Paper account needs a funded live account.

See docs/vendors.md. To build it, add the adapter in this package and replace
``planned`` with the matching factory on ``PLUGIN``.
"""

from bayes_broker.vendors.interface import Capability, VendorPlugin

PLUGIN = VendorPlugin(
    key="interactive_brokers",
    name="Interactive Brokers",
    planned=frozenset({Capability.PAPER_TRADING}),
)
