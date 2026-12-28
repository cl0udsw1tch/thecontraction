"""Alpaca broker plugin, not built yet.

Free paper-only accounts with multi-leg options orders.

See docs/vendors.md. To build it, add the adapter in this package and set ``factory`` on
``PLUGIN``.
"""

from api.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="alpaca", name="Alpaca")
