"""Tradier broker plugin, not built yet.

Sandbox with 15-minute delayed fills.

See docs/vendors.md. To build it, add a ``trading_engine.Venue`` adapter in this package and
set ``live`` on ``PLUGIN``.
"""

from trading_worker.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="tradier", name="Tradier")
