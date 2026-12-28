"""tastytrade broker plugin, not built yet.

Cert sandbox that resets daily; fills at mid.

See docs/vendors.md. To build it, add a ``trading_engine.Venue`` adapter in this package and
set ``live`` on ``PLUGIN``.
"""

from trading_worker.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="tastytrade", name="tastytrade")
