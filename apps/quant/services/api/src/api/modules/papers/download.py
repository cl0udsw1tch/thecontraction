"""Downloading paper PDFs from their public URLs."""

from typing import Final

import httpx

from .errors import PaperFetchError

_MAX_BYTES: Final = 50 * 1024 * 1024
_USER_AGENT: Final = "bayes-broker/0.1 (research library archiver)"


async def download(url: str) -> bytes:
    """The content at ``url``, following redirects. Raises ``PaperFetchError`` if it
    can't be downloaded or is larger than 50 MB."""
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
                    raise PaperFetchError(f"{url} is larger than {_MAX_BYTES} bytes")
            return bytes(content)
    except httpx.HTTPError as error:
        raise PaperFetchError(f"Couldn't download {url}: {error}") from error
