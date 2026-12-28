from collections.abc import Sequence
from typing import Protocol

from .models import ModelId, TrainedModel


class ModelRepository(Protocol):
    """Storage operations for trained models. Each database plugin implements this."""

    async def all(self, key: str | None = None) -> Sequence[TrainedModel]:
        """The models (with ``key``, if given): by key, newest version first."""
        ...

    async def get(self, model_id: ModelId) -> TrainedModel | None: ...

    async def latest_version(self, key: str) -> int | None:
        """The highest version registered under ``key``, or None if there's none."""
        ...

    async def add(self, model: TrainedModel) -> TrainedModel:
        """Raise ``ModelVersionConflictError`` if its key and version are taken."""
        ...
