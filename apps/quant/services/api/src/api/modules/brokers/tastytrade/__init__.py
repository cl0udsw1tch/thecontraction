"""tastytrade broker plugin, not built yet.

Cert sandbox that resets daily; fills at mid.

See docs/vendors.md. To build it, add the adapter in this package and set ``factory`` on
``PLUGIN``.
"""

from api.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="tastytrade", name="tastytrade")
