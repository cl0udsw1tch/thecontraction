"""Interactive Brokers broker plugin, not built yet.

Paper account needs a funded live account.

See docs/vendors.md. To build it, add the adapter in this package and set ``factory`` on
``PLUGIN``.
"""

from api.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="interactive_brokers", name="Interactive Brokers")
