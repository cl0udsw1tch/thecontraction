from bayes_broker.fetchers.interface import FetcherPlugin

from .fetcher import HttpFetcher

PLUGIN = FetcherPlugin(key="http", name="Direct HTTP", factory=HttpFetcher)
