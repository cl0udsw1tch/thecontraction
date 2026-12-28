from pydantic import PostgresDsn, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from bayes_broker.environment import ENV_FILE
from bayes_broker.errors import ConfigurationError


class PostgresSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    database_url: PostgresDsn  # postgresql+asyncpg://user:password@host:port/database


def load_settings() -> PostgresSettings:
    try:
        return PostgresSettings()
    except ValidationError as error:
        raise ConfigurationError(
            "The postgres database plugin needs DATABASE_URL in backend/.env"
        ) from error
