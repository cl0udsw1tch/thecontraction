from bayes_broker.vendors.interface import BacktestEngine, Capability, VendorContext, VendorPlugin

from .backtest_engine import QuantConnectBacktestEngine
from .client import QuantConnectClient
from .settings import load_settings


def _backtest_engine(context: VendorContext) -> BacktestEngine:
    client = QuantConnectClient(load_settings())
    context.resources.push_async_callback(client.aclose)
    return QuantConnectBacktestEngine(client)


PLUGIN = VendorPlugin(
    key="quantconnect",
    name="QuantConnect",
    backtest_engine=_backtest_engine,
    # Paper trading needs the Researcher tier plus a live node; its API isn't verified yet.
    planned=frozenset({Capability.PAPER_TRADING}),
)
