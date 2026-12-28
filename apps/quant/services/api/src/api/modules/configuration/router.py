from fastapi import APIRouter

from api.modules.users.dependencies import CurrentUser

from .dependencies import ConfigurationServiceDep
from .schemas import ConfigurationRead, ConfigurationWrite, VendorOptionsRead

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


@router.get("/vendors")
async def list_vendor_options(
    _: CurrentUser, configuration: ConfigurationServiceDep
) -> VendorOptionsRead:
    return configuration.vendor_options()
