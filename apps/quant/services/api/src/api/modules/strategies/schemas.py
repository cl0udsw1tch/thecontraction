from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, JsonValue

from api.modules.market_history.schemas import ContractRead

from .service import AnalysisReport


class AnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    parameters: dict[str, JsonValue] = Field(default_factory=dict)
    start: date
    end: date
    current: date | None = None  # The current tick; defaults to the last observation.


class EstimateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    mean: float
    std: float


class AnalysisPointRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    time: datetime
    price: float
    bid: float
    ask: float
    posterior: EstimateRead | None
    forecast: EstimateRead | None
    signal: Literal["buy", "sell", "hold"] | None


class ForecastPointRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    time: datetime
    steps_ahead: int
    estimate: EstimateRead


class StateEstimateRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    variable: str
    estimate: EstimateRead


class AnalysisRead(BaseModel):
    strategy: str
    fingerprint: str
    source: str
    contract: ContractRead
    points: list[AnalysisPointRead]
    prior_start: datetime
    prior_end: datetime
    current: datetime
    current_price: float
    forecast: list[ForecastPointRead]
    map_estimate: float
    decision: Literal["buy", "sell", "hold"]
    state: list[StateEstimateRead]
    variables: list[str]
    notes: list[str]

    @classmethod
    def of(cls, report: AnalysisReport) -> "AnalysisRead":
        a = report.analysis
        return cls(
            strategy=report.strategy,
            fingerprint=report.fingerprint,
            source=report.source,
            contract=ContractRead.of(report.contract),
            points=[AnalysisPointRead.model_validate(p) for p in a.points],
            prior_start=a.prior_start,
            prior_end=a.prior_end,
            current=a.current,
            current_price=a.current_price,
            forecast=[ForecastPointRead.model_validate(f) for f in a.forecast],
            map_estimate=a.map_estimate,
            decision=a.decision,
            state=[StateEstimateRead.model_validate(s) for s in a.state],
            variables=list(a.variables),
            notes=list(a.notes),
        )


class EquationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    label: str
    latex: str


class StrategyRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    key: str
    name: str
    description: str
    version: str
    analyzable: bool
    equations: list[EquationRead]
    parameters_schema: dict[str, JsonValue]
    defaults: dict[str, JsonValue]
