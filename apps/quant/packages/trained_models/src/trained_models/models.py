import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from enum import StrEnum
from typing import NewType

from market_types.json_types import JsonObject

ModelId = NewType("ModelId", uuid.UUID)


class ModelOrigin(StrEnum):
    TRAINED = "trained"  # We trained it; the source fields record how.
    IMPORTED = "imported"  # Someone else's file.


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelSpec:
    """What's said about a model when it's registered; the service adds the rest."""

    key: str  # kebab-case; one key holds successive versions of a model.
    name: str
    format: str  # A model format plugin key, e.g. "joblib".
    origin: ModelOrigin
    description: str | None = None
    source_repo: str | None = None  # Key of the outside repository, or None for this one.
    source_commit: str | None = None  # The commit of the source repository.
    source_path: str | None = None  # The script or notebook that trained it, in that repo.
    trained_at: datetime | None = None
    parameters: JsonObject = field(default_factory=dict)  # Hyperparameters.
    metrics: JsonObject = field(default_factory=dict)  # Evaluation results.


# Entities are plain dataclasses that know nothing about storage (see users.models).
@dataclass(eq=False, kw_only=True)
class TrainedModel:
    """A trained model's file and what we know about it. Key and version identify it;
    the file lives in the object store and is pinned by its SHA-256."""

    key: str
    version: int  # 1, 2, ... within the key.
    name: str
    format: str
    origin: ModelOrigin
    sha256: str  # Hex digest of the file, checked whenever the file is read back.
    size_bytes: int
    storage_key: str
    description: str | None = None
    source_repo: str | None = None
    source_commit: str | None = None
    source_path: str | None = None
    trained_at: datetime | None = None
    parameters: JsonObject = field(default_factory=dict)
    metrics: JsonObject = field(default_factory=dict)
    id: ModelId = field(default_factory=lambda: ModelId(uuid.uuid4()))
    registered_at: datetime = field(default_factory=lambda: datetime.now(UTC))
