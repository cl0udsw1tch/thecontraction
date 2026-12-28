from pydantic import Field, SecretStr, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from bayes_broker.environment import ENV_FILE
from bayes_broker.errors import ConfigurationError


class S3Settings(BaseSettings):
    """This project's own AWS account, read only from backend/.env (``AWS__*``).

    Deliberately not taken from ~/.aws or exported ``AWS_*`` variables: other AWS
    accounts may be configured on the same machine, and the default credential
    chain would silently use them.
    """

    model_config = SettingsConfigDict(env_file=ENV_FILE, env_prefix="AWS__", extra="ignore")

    account_id: str = Field(pattern=r"^\d{12}$")
    access_key_id: str
    secret_access_key: SecretStr
    region: str = "us-east-1"
    bucket: str = "bayes-broker-market-data"


def load_settings() -> S3Settings:
    try:
        return S3Settings()
    except ValidationError as error:
        raise ConfigurationError(
            "The s3 storage plugin needs AWS__ACCOUNT_ID, AWS__ACCESS_KEY_ID and "
            "AWS__SECRET_ACCESS_KEY in backend/.env (or set STORAGE_BACKEND=local)"
        ) from error
