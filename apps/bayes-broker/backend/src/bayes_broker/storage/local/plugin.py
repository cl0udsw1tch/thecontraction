import asyncio
from pathlib import Path
from typing import override

from duckdb import DuckDBPyConnection
from pydantic_settings import BaseSettings, SettingsConfigDict

from bayes_broker.environment import BACKEND_ROOT, ENV_FILE
from bayes_broker.storage.errors import StoredObjectNotFoundError
from bayes_broker.storage.interface import ObjectStore, StoragePlugin


class LocalStorageSettings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE, env_prefix="LOCAL_STORAGE__", extra="ignore"
    )

    root: Path = BACKEND_ROOT / "data" / "market"


class LocalStore(ObjectStore):
    """Files under a local directory, laid out exactly as in any other store."""

    def __init__(self, root: Path) -> None:
        self._root = root.resolve()

    @override
    def location(self, key: str) -> str:
        return str(self._root / key)

    @override
    def configure(self, connection: DuckDBPyConnection) -> None:
        """Local files need no extensions or credentials."""

    @override
    async def read(self, key: str) -> bytes:
        try:
            return await asyncio.to_thread(self._path(key).read_bytes)
        except FileNotFoundError as error:
            raise StoredObjectNotFoundError(f"No stored object {key!r}") from error

    @override
    async def write(self, key: str, data: bytes, content_type: str) -> None:
        """The content type isn't kept: local files are typed by their extension."""
        await asyncio.to_thread(_write, self._path(key), data)

    def _path(self, key: str) -> Path:
        path = (self._root / key).resolve()
        if not path.is_relative_to(self._root):
            raise ValueError(f"Key {key!r} is outside the store")
        return path


def _write(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def _create() -> ObjectStore:
    return LocalStore(LocalStorageSettings().root)


PLUGIN = StoragePlugin(key="local", name="Local directory", factory=_create)
