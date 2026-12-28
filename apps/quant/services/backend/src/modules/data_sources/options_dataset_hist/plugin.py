from functools import partial

from modules.data_sources.interface import (
    ChainSource,
    DataSourceContext,
    DataSourcePlugin,
    HistorySource,
)

from .feed import COVERAGE, NAME, feed
from .history import OptionsDatasetHistory


def _chains(context: DataSourceContext) -> ChainSource:
    return ChainSource(name=NAME, coverage=COVERAGE, feed=partial(feed, context.store))


def _history(context: DataSourceContext) -> HistorySource:
    return OptionsDatasetHistory(context.store)


PLUGIN = DataSourcePlugin(key="options_dataset_hist", name=NAME, chains=_chains, history=_history)
