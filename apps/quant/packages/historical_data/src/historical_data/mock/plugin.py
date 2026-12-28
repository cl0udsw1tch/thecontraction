from historical_data.interface import HistoricalSourceContext, HistoricalSourcePlugin, HistorySource

from .history import MockHistory


def _history(context: HistoricalSourceContext) -> HistorySource:
    return MockHistory()


PLUGIN = HistoricalSourcePlugin(key="mock", name="Mock market (synthetic)", history=_history)
