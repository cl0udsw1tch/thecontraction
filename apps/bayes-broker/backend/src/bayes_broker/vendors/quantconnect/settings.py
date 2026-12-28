from pydantic import HttpUrl, SecretStr, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from bayes_broker.environment import ENV_FILE
from bayes_broker.vendors.errors import VendorConfigurationError


class QuantConnectSettings(BaseSettings):
    """Credentials from quantconnect.com/account. API access needs the Researcher tier."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE, env_prefix="QUANTCONNECT__", extra="ignore"
    )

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
            "(QUANTCONNECT__USER_ID and QUANTCONNECT__API_TOKEN in backend/.env)"
        ) from error
