"""Alpaca broker plugin, not built yet.

Free paper-only accounts with multi-leg options orders.

See docs/vendors.md. To build it, add a ``trading_engine.Venue`` adapter in this package and
set ``live`` on ``PLUGIN``.
"""

from trading_worker.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="alpaca", name="Alpaca")
