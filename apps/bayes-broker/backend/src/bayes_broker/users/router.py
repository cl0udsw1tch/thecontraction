from fastapi import APIRouter, status

from bayes_broker.api.deps import CurrentUser, UserServiceDep

from .schemas import UserCreate, UserRead

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me")
async def read_current_user(user: CurrentUser) -> UserRead:
    return UserRead.model_validate(user)


@router.get("")
async def list_users(_: CurrentUser, users: UserServiceDep) -> list[UserRead]:
    return [UserRead.model_validate(user) for user in await users.all()]


@router.post("", status_code=status.HTTP_201_CREATED)
async def register_user(body: UserCreate, _: CurrentUser, users: UserServiceDep) -> UserRead:
    return UserRead.model_validate(await users.register(body.email, body.display_name))
