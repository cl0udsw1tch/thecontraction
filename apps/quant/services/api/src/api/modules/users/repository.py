from collections.abc import Sequence
from typing import Protocol

from .models import User, UserId


class UserRepository(Protocol):
    """Storage operations for users. Each database plugin implements this."""

    async def get(self, user_id: UserId) -> User | None: ...

    async def all(self) -> Sequence[User]: ...

    async def add(self, user: User) -> User:
        """Raise ``EmailAlreadyRegisteredError`` if the email is taken."""
        ...
