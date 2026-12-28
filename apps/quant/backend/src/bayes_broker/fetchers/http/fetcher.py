from typing import Final, override

import httpx

from bayes_broker.fetchers.errors import FetchError
from bayes_broker.fetchers.interface import Document, DocumentFetcher

_MAX_BYTES: Final = 50 * 1024 * 1024
_USER_AGENT: Final = "bayes-broker/0.1 (research library archiver)"


class HttpFetcher(DocumentFetcher):
    @override
    async def fetch(self, url: str) -> Document:
        try:
            async with (
                httpx.AsyncClient(
                    follow_redirects=True, timeout=60, headers={"User-Agent": _USER_AGENT}
                ) as client,
                client.stream("GET", url) as response,
            ):
                response.raise_for_status()
                content = bytearray()
                async for chunk in response.aiter_bytes():
                    content.extend(chunk)
                    if len(content) > _MAX_BYTES:
                        raise FetchError(f"{url} is larger than {_MAX_BYTES} bytes")
                return Document(
                    url=str(response.url),
                    content=bytes(content),
                    content_type=response.headers.get("Content-Type"),
                )
        except httpx.HTTPError as error:
            raise FetchError(f"Couldn't download {url}: {error}") from error
