from pydantic import HttpUrl, SecretStr, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from domain.errors import VendorConfigurationError


class QuantConnectSettings(BaseSettings):
    """Credentials from quantconnect.com/account. API access needs the Researcher tier."""

    model_config = SettingsConfigDict(env_prefix="QUANTCONNECT__", extra="ignore")

    user_id: str
    api_token: SecretStr
    organization_id: str | None = None
    base_url: HttpUrl = HttpUrl("https://www.quantconnect.com/api/v2/")


def load_settings() -> QuantConnectSettings:
    try:
        return QuantConnectSettings()
    except ValidationError as error:
        raise VendorConfigurationError(
            "QuantConnect credentials are not set "
            "(QUANTCONNECT__USER_ID and QUANTCONNECT__API_TOKEN in services/backtest_worker/.env)"
        ) from error
