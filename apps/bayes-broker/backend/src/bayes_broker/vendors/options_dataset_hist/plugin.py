from functools import partial

from bayes_broker.vendors.interface import HistorySource, MarketData, VendorContext, VendorPlugin

from .feed import COVERAGE, NAME, feed
from .history import OptionsDatasetHistory


def _market_data(context: VendorContext) -> MarketData:
    return MarketData(name=NAME, coverage=COVERAGE, feed=partial(feed, context.store))


def _history(context: VendorContext) -> HistorySource:
    return OptionsDatasetHistory(context.store)


PLUGIN = VendorPlugin(
    key="options_dataset_hist", name=NAME, market_data=_market_data, history=_history
)
