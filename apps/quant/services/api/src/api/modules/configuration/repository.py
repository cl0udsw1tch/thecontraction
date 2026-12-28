from typing import Protocol

from .models import AppConfiguration


class ConfigurationRepository(Protocol):
    """Storage operations for the configuration. Each database plugin implements this."""

    async def get(self) -> AppConfiguration:
        """The single configuration. Every database plugin must seed it on setup."""
        ...
