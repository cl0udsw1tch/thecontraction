from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, JsonValue, PositiveInt

from api.modules.users.models import UserId

from .models import DeploymentId, DeploymentStatus


class DeploymentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    strategy: str
    parameters: dict[str, JsonValue] = Field(default_factory=dict)
    initial_cash: PositiveInt | None = None  # Falls back to the configured default.


class DeploymentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: DeploymentId
    created_by_id: UserId
    strategy_key: str
    parameters: dict[str, JsonValue]
    vendor: str
    status: DeploymentStatus
    initial_cash: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    stopped_at: datetime | None
