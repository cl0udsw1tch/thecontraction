"""Core settings: which plugin backs each component, plus app-wide knobs.

Plugins read their own settings (e.g. ``DATABASE_URL`` for postgres, ``AWS__*`` for
s3, ``QUANTCONNECT__*`` for QuantConnect), so adding a plugin never touches this
file. User-facing choices (vendors, default cash) live in the database instead;
see ``configuration``.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict

import environment  # noqa: F401  (loads services/api/.env into the environment)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra="ignore")

    database_backend: str = "postgres"
    storage_backend: str = "s3"
    auth_backend: str = "dev_header"
    engine_poll_seconds: float = 10.0
