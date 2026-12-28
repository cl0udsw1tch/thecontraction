"""Interactive Brokers broker plugin, not built yet.

Paper account needs a funded live account.

See docs/vendors.md. To build it, add a ``trading_engine.Venue`` adapter in this package and
set ``live`` on ``PLUGIN``.
"""

from trading_worker.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="interactive_brokers", name="Interactive Brokers")
