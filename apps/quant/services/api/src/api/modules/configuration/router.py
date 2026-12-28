from fastapi import APIRouter

from api.modules.users.dependencies import CurrentUser

from .dependencies import ConfigurationServiceDep
from .schemas import ConfigurationRead, ConfigurationWrite

router = APIRouter(prefix="/configuration", tags=["configuration"])


@router.get("")
async def read_configuration(
    _: CurrentUser, configuration: ConfigurationServiceDep
) -> ConfigurationRead:
    return ConfigurationRead.model_validate(await configuration.get())


@router.put("")
async def replace_configuration(
    body: ConfigurationWrite, user: CurrentUser, configuration: ConfigurationServiceDep
) -> ConfigurationRead:
    return ConfigurationRead.model_validate(await configuration.replace(body, user.id))
