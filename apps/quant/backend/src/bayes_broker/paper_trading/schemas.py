from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, JsonValue, PositiveInt

from bayes_broker.users.models import UserId

from .models import PaperTradingSessionId, PaperTradingStatus


class PaperTradingSessionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    algorithm: str
    parameters: dict[str, JsonValue] = Field(default_factory=dict)
    initial_cash: PositiveInt | None = None  # Falls back to the configured default.


class PaperTradingSessionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: PaperTradingSessionId
    created_by_id: UserId
    algorithm_key: str
    parameters: dict[str, JsonValue]
    vendor: str
    status: PaperTradingStatus
    initial_cash: int
    error: str | None
    created_at: datetime
    started_at: datetime | None
    stopped_at: datetime | None
