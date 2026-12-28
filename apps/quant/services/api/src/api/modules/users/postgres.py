"""Postgres tables and repository for users."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import Column, String, Table, Uuid, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from api.modules.users.errors import EmailAlreadyRegisteredError
from api.modules.users.models import User, UserId
from api.modules.users.repository import UserRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import created_at_column, mapper_registry, metadata
from persistence.db.postgres.transaction import session_of

users: Final = Table(
    "users",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("email", String(320), nullable=False, unique=True),
    Column("display_name", String(120), nullable=False),
    created_at_column(),
)

mapper_registry.map_imperatively(User, users)


class PostgresUserRepository(UserRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def get(self, user_id: UserId) -> User | None:
        return await self._session.get(User, user_id)

    @override
    async def all(self) -> Sequence[User]:
        return (await self._session.scalars(select(User).order_by(users.c.created_at))).all()

    @override
    async def add(self, user: User) -> User:
        self._session.add(user)
        try:
            await self._session.flush()
        except IntegrityError as error:
            # The unique index is the only race-free duplicate check, so translate
            # its violation rather than pre-checking with a SELECT.
            raise EmailAlreadyRegisteredError(f"{user.email} is already registered") from error
        return user


def repository(transaction: Transaction) -> UserRepository:
    return PostgresUserRepository(session_of(transaction))
