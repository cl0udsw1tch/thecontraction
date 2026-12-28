from collections.abc import Sequence

from bayes_broker.db.interface import UnitOfWorkFactory

from .errors import UserNotFoundError
from .models import User, UserId


class UserService:
    def __init__(self, unit_of_work: UnitOfWorkFactory) -> None:
        self._unit_of_work = unit_of_work

    async def get(self, user_id: UserId) -> User:
        async with self._unit_of_work() as uow:
            user = await uow.users.get(user_id)
        if user is None:
            raise UserNotFoundError(f"No user with id {user_id}")
        return user

    async def all(self) -> Sequence[User]:
        async with self._unit_of_work() as uow:
            return await uow.users.all()

    async def register(self, email: str, display_name: str) -> User:
        user = User(email=email.strip().lower(), display_name=display_name.strip())
        async with self._unit_of_work() as uow:
            return await uow.users.add(user)
