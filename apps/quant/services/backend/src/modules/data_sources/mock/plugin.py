from modules.data_sources.interface import DataSourceContext, DataSourcePlugin, HistorySource

from .history import MockHistory


def _history(context: DataSourceContext) -> HistorySource:
    return MockHistory()


PLUGIN = DataSourcePlugin(key="mock", name="Mock market (synthetic)", history=_history)
