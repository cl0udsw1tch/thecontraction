from bayes_broker.vendors.interface import HistorySource, VendorContext, VendorPlugin

from .history import MockHistory


def _history(context: VendorContext) -> HistorySource:
    return MockHistory()


PLUGIN = VendorPlugin(key="mock", name="Mock market (synthetic)", history=_history)
