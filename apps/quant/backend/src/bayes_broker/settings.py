"""Core settings: which plugin backs each component, plus app-wide knobs.

Plugins read their own settings (e.g. ``DATABASE_URL`` for postgres, ``AWS__*`` for
s3, ``QUANTCONNECT__*`` for QuantConnect), so adding a plugin never touches this
file. User-facing choices (vendors, default cash) live in the database instead;
see ``configuration``.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict

from bayes_broker.environment import ENV_FILE


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ENV_FILE, extra="ignore")

    database_backend: str = "postgres"
    storage_backend: str = "s3"
    auth_backend: str = "dev_header"
    fetcher_backend: str = "http"
    engine_poll_seconds: float = 10.0
