from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from bayes_broker.users.models import UserId


class TrackedTickerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    symbol: str
    added_by_id: UserId | None
    added_at: datetime


class TrackRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    symbol: str = Field(min_length=1, max_length=10)
