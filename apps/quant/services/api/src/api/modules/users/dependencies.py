"""FastAPI dependencies for users: the service, and the calling user."""

from typing import Annotated

from fastapi import Depends, HTTPException, Request, status

from api.container import ContainerDep
from persistence.db.interface import scope

from . import postgres
from .errors import UserNotFoundError
from .models import User
from .service import UserService


def get_user_service(container: ContainerDep) -> UserService:
    return UserService(scope(container.database, postgres.repository))


UserServiceDep = Annotated[UserService, Depends(get_user_service)]


async def get_current_user(
    request: Request, container: ContainerDep, users: UserServiceDep
) -> User:
    """The calling user, identified by the configured auth plugin."""
    user_id = await container.authenticator.authenticate(request.headers)
    if user_id is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        return await users.get(user_id)
    except UserNotFoundError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Unknown user") from None


CurrentUser = Annotated[User, Depends(get_current_user)]
