from datetime import datetime

from pydantic import BaseModel, ConfigDict, PositiveInt

from api.modules.users.models import UserId


class ConfigurationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    default_initial_cash: int
    updated_at: datetime
    updated_by_id: UserId | None


class ConfigurationWrite(BaseModel):
    """Full replacement of the configuration (PUT semantics)."""

    model_config = ConfigDict(extra="forbid")

    default_initial_cash: PositiveInt
