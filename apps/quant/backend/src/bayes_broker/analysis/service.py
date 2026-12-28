from collections.abc import Mapping
from dataclasses import dataclass, replace
from datetime import UTC, date, datetime, time
from typing import Final
from zoneinfo import ZoneInfo

from bayes_broker.algorithm_catalog.service import AlgorithmCatalog
from bayes_broker.algorithms.analysis import Analysis, BayesianAlgorithm
from bayes_broker.algorithms.market import OptionContract
from bayes_broker.json_types import JsonValue
from bayes_broker.vendors.interface import VendorKey
from bayes_broker.vendors.manager import VendorManager

from .errors import InvalidAnalysisRequestError

_NEW_YORK: Final = ZoneInfo("America/New_York")


@dataclass(frozen=True, slots=True)
class AnalysisReport:
    algorithm: str
    fingerprint: str  # Identity of this algorithm under this exact configuration.
    source: str
    contract: OptionContract
    analysis: Analysis


class AnalysisService:
    """Runs a Bayesian algorithm over a contract's history, for the algorithm page."""

    def __init__(self, vendors: VendorManager, algorithms: AlgorithmCatalog) -> None:
        self._vendors = vendors
        self._algorithms = algorithms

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
        parameters = self._algorithms.parse_parameters(key, raw_parameters)
        algorithm = self._algorithms.resolve(key)(parameters)
        if not isinstance(algorithm, BayesianAlgorithm):
            raise InvalidAnalysisRequestError(f"{key} can't be analysed")
        history = self._vendors.history_source(VendorKey(algorithm.data_source))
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
            analysis = algorithm.analyze(observations, until)
        except ValueError as error:
            raise InvalidAnalysisRequestError(str(error)) from error
        # Show the requested range, widened to include the prior window.
        first = min(start, analysis.prior_start.date())
        visible = tuple(point for point in analysis.points if point.time.date() >= first)
        return AnalysisReport(
            algorithm=key,
            fingerprint=self._algorithms.fingerprint(key, parameters),
            source=algorithm.data_source,
            contract=algorithm.contract,
            analysis=replace(analysis, points=visible),
        )
