from datetime import datetime

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field

from api.schema_types import CommitSha, Slug
from market_types.json_types import JsonObject
from trained_models.models import ModelId, ModelOrigin, ModelSpec


class ModelFormatRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    key: str
    name: str
    extension: str
    runs_code: bool  # Loading a file can run code, so only models we trained use it.


class TrainedModelRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: ModelId
    key: str
    version: int
    name: str
    description: str | None
    format: str  # A ModelFormatRead key.
    origin: ModelOrigin
    sha256: str
    size_bytes: int
    source_repo: str | None  # Key of the outside repository, or None for this one.
    source_commit: str | None
    source_path: str | None
    trained_at: datetime | None
    parameters: JsonObject
    metrics: JsonObject
    registered_at: datetime


class ModelRegistration(BaseModel):
    """A model as the CLI registers it."""

    model_config = ConfigDict(extra="forbid")

    key: Slug
    name: str = Field(min_length=1)
    format: str
    origin: ModelOrigin
    description: str | None = None
    source_repo: Slug | None = None
    source_commit: CommitSha | None = None
    source_path: str | None = Field(default=None, min_length=1)
    trained_at: AwareDatetime | None = None
    parameters: JsonObject = Field(default_factory=dict)
    metrics: JsonObject = Field(default_factory=dict)

    def to_spec(self) -> ModelSpec:
        return ModelSpec(
            key=self.key,
            name=self.name.strip(),
            format=self.format,
            origin=self.origin,
            description=self.description,
            source_repo=self.source_repo,
            source_commit=self.source_commit,
            source_path=self.source_path,
            trained_at=self.trained_at,
            parameters=self.parameters,
            metrics=self.metrics,
        )
