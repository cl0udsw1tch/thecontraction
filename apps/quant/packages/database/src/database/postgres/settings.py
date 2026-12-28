from pydantic import PostgresDsn, ValidationError
from pydantic_settings import BaseSettings, SettingsConfigDict

from domain.errors import ConfigurationError


class PostgresSettings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    database_url: PostgresDsn  # postgresql+asyncpg://user:password@host:port/database


def load_settings() -> PostgresSettings:
    try:
        return PostgresSettings()
    except ValidationError as error:
        raise ConfigurationError(
            "The postgres database plugin needs DATABASE_URL (in the service's .env)"
        ) from error
