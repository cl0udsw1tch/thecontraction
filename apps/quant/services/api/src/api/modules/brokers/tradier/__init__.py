"""Tradier broker plugin, not built yet.

Sandbox with 15-minute delayed fills.

See docs/vendors.md. To build it, add the adapter in this package and set ``factory`` on
``PLUGIN``.
"""

from api.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="tradier", name="Tradier")
