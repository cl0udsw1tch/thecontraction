from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, PositiveInt

from bayes_broker.users.models import UserId


class ConfigurationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    backtest_vendor: str
    paper_trading_vendor: str | None
    default_initial_cash: int
    updated_at: datetime
    updated_by_id: UserId | None


class ConfigurationWrite(BaseModel):
    """Full replacement of the configuration (PUT semantics)."""

    model_config = ConfigDict(extra="forbid")

    backtest_vendor: str = Field(min_length=1)  # A vendor plugin key.
    paper_trading_vendor: str | None = Field(min_length=1)
    default_initial_cash: PositiveInt


class VendorRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    key: str
    name: str
    implemented: bool


class VendorOptionsRead(BaseModel):
    backtest: list[VendorRead]
    paper_trading: list[VendorRead]
