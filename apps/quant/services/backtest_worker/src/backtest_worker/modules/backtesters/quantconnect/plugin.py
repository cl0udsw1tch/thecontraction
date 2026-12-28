from backtest_worker.modules.backtesters.interface import (
    Backtester,
    BacktesterContext,
    BacktesterPlugin,
)

from .backtester import QuantConnectBacktester
from .client import QuantConnectClient
from .settings import load_settings


def _backtester(context: BacktesterContext) -> Backtester:
    client = QuantConnectClient(load_settings())
    context.resources.push_async_callback(client.aclose)
    return QuantConnectBacktester(client)


PLUGIN = BacktesterPlugin(key="quantconnect", name="QuantConnect", factory=_backtester)
