from typing import Protocol


class HealthRepository(Protocol):
    async def ping(self) -> bool:
        """Whether the database answers. Must not raise."""
        ...
