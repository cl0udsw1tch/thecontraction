from collections.abc import Sequence

from persistence.db.interface import TransactionScope

from .errors import UserNotFoundError
from .models import User, UserId
from .repository import UserRepository


class UserService:
    def __init__(self, repository: TransactionScope[UserRepository]) -> None:
        self._repository = repository

    async def get(self, user_id: UserId) -> User:
        async with self._repository() as repository:
            user = await repository.get(user_id)
        if user is None:
            raise UserNotFoundError(f"No user with id {user_id}")
        return user

    async def all(self) -> Sequence[User]:
        async with self._repository() as repository:
            return await repository.all()

    async def register(self, email: str, display_name: str) -> User:
        user = User(email=email.strip().lower(), display_name=display_name.strip())
        async with self._repository() as repository:
            return await repository.add(user)
