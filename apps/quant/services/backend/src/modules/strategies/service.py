import asyncio
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, replace
from datetime import UTC, date, datetime, time
from typing import Final
from zoneinfo import ZoneInfo

from core.market import OptionContract
from json_types import JsonObject, JsonValue
from modules.data_sources.manager import DataSources
from plugins import VendorKey
from portable.strategies.analysis import Analysis, BayesianStrategy
from portable.strategies.registry import StrategyRegistry
from portable.strategies.serialization import to_json

from .errors import InvalidAnalysisRequestError

_NEW_YORK: Final = ZoneInfo("America/New_York")


@dataclass(frozen=True, slots=True)
class AnalysisReport:
    algorithm: str
    fingerprint: str  # Identity of this algorithm under this exact configuration.
    source: str
    contract: OptionContract
    analysis: Analysis


@dataclass(frozen=True, slots=True)
class Equation:
    label: str
    latex: str


@dataclass(frozen=True, slots=True)
class StrategyDescriptor:
    key: str
    name: str
    description: str
    version: str
    analyzable: bool  # Can be analysed over a contract's history (a Bayesian strategy).
    equations: tuple[Equation, ...]
    parameters_schema: JsonObject
    defaults: JsonObject


class StrategyService:
    """Strategies as the UI sees them: listed, described, and analysed over history."""

    def __init__(self, data_sources: DataSources, registry: StrategyRegistry) -> None:
        self._data_sources = data_sources
        self._registry = registry

    def all(self) -> Sequence[StrategyDescriptor]:
        return [self.describe(key) for key in self._registry.strategy_keys()]

    def describe(self, key: str) -> StrategyDescriptor:
        strategy = self._registry.get(key)
        equations = getattr(strategy, "equations", ())
        return StrategyDescriptor(
            key=strategy.key,
            name=strategy.name,
            description=strategy.description,
            version=strategy.version,
            analyzable=callable(getattr(strategy, "analyze", None)),
            equations=tuple(Equation(label, latex) for label, latex in equations),
            parameters_schema=self._registry.parameters_schema(key),
            defaults=to_json(strategy.parameters_type()),
        )

    async def analyze(
        self,
        key: str,
        raw_parameters: Mapping[str, JsonValue],
        start: date,
        end: date,
        current: date | None,
    ) -> AnalysisReport:
        if end <= start:
            raise InvalidAnalysisRequestError("end must be after start")
        parameters = self._registry.validate_parameters(key, raw_parameters)
        algorithm = self._registry.get(key)(parameters)
        if not isinstance(algorithm, BayesianStrategy):
            raise InvalidAnalysisRequestError(f"{key} can't be analysed")
        history = self._data_sources.history(VendorKey(algorithm.data_source))
        observations = await history.contract_history(
            algorithm.contract, algorithm.history_start(start), end
        )
        if len(observations) < 3:
            raise InvalidAnalysisRequestError(
                f"{algorithm.data_source} has too little data for "
                f"{algorithm.contract.symbol} between {start} and {end}"
            )
        until = (
            datetime.combine(current, time.max, _NEW_YORK).astimezone(UTC)
            if current is not None
            else observations[-1].time
        )
        try:
            # CPU-bound: off the event loop, so other requests aren't blocked meanwhile.
            analysis = await asyncio.to_thread(algorithm.analyze, observations, until)
        except ValueError as error:
            raise InvalidAnalysisRequestError(str(error)) from error
        # Show the requested range, widened to include the prior window.
        first = min(start, analysis.prior_start.date())
        visible = tuple(point for point in analysis.points if point.time.date() >= first)
        return AnalysisReport(
            algorithm=key,
            fingerprint=self._registry.fingerprint(key, parameters),
            source=algorithm.data_source,
            contract=algorithm.contract,
            analysis=replace(analysis, points=visible),
        )
