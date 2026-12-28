from functools import partial

from historical_data.interface import (
    ChainSource,
    HistoricalSourceContext,
    HistoricalSourcePlugin,
    HistorySource,
)

from .feed import COVERAGE, NAME, feed
from .history import OptionsDatasetHistory


def _chains(context: HistoricalSourceContext) -> ChainSource:
    return ChainSource(name=NAME, coverage=COVERAGE, feed=partial(feed, context.store))


def _history(context: HistoricalSourceContext) -> HistorySource:
    return OptionsDatasetHistory(context.store)


PLUGIN = HistoricalSourcePlugin(
    key="options_dataset_hist", name=NAME, chains=_chains, history=_history
)
