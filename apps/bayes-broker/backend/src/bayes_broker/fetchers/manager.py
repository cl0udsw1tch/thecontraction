from bayes_broker import fetchers
from bayes_broker.plugins import discover, select

from .interface import DocumentFetcher, FetcherPlugin


def create_fetcher(backend: str) -> DocumentFetcher:
    """Build the fetcher plugin selected by ``FETCHER_BACKEND``."""
    return select(discover(fetchers, FetcherPlugin), backend, "fetcher").factory()
