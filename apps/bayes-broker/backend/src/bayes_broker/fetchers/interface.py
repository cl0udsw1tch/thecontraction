"""The fetcher contract: downloading documents from the web.

Features that keep copies of outside documents (archived papers) depend on this
interface, never on an HTTP client, so how documents are reached (directly, through an
institutional proxy, through a headless browser) is a plugin choice. A fetcher plugin
is a subpackage of ``fetchers`` exposing ``PLUGIN: FetcherPlugin``.
"""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Protocol

from bayes_broker.plugins import Plugin


@dataclass(frozen=True, slots=True)
class Document:
    url: str  # Where it was finally served from, after redirects.
    content: bytes
    content_type: str | None


class DocumentFetcher(Protocol):
    async def fetch(self, url: str) -> Document:
        """The document at ``url``. Raises ``FetchError`` if it can't be downloaded."""
        ...


@dataclass(frozen=True, slots=True, kw_only=True)
class FetcherPlugin(Plugin):
    factory: Callable[[], DocumentFetcher]
