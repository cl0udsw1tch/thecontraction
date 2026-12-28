"""QuantConnect broker plugin, not built yet.

Paper trading needs the Researcher tier plus a live node; its API isn't verified yet.
See docs/vendors.md. Backtests on QuantConnect are ``backtesters/quantconnect``.
"""

from trading_engine.modules.brokers.interface import BrokerPlugin

PLUGIN = BrokerPlugin(key="quantconnect", name="QuantConnect")
