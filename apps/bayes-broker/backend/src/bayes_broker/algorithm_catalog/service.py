from collections.abc import Mapping, Sequence
from dataclasses import dataclass, fields
from typing import Any

from pydantic import TypeAdapter, ValidationError

from bayes_broker.algorithms import ALGORITHMS, Algorithm, AlgorithmParameters
from bayes_broker.algorithms.fingerprint import fingerprint
from bayes_broker.algorithms.serialization import to_json
from bayes_broker.json_types import JsonObject, JsonValue

from .errors import InvalidParametersError, UnknownAlgorithmError


@dataclass(frozen=True, slots=True)
class Equation:
    label: str
    latex: str


@dataclass(frozen=True, slots=True)
class AlgorithmDescriptor:
    key: str
    name: str
    description: str
    version: str
    analyzable: bool  # Can be analysed over a contract's history (a Bayesian algorithm).
    equations: tuple[Equation, ...]
    parameters_schema: JsonObject
    defaults: JsonObject


class AlgorithmCatalog:
    """Server-side view of the portable ``algorithms`` registry.

    The algorithms themselves are portable (they run inside vendor runtimes), so
    discovery and parameter validation with pydantic live here instead.
    """

    def __init__(self) -> None:
        self._adapters: Mapping[str, TypeAdapter[AlgorithmParameters]] = {
            key: TypeAdapter(algorithm.parameters_type) for key, algorithm in ALGORITHMS.items()
        }

    def all(self) -> Sequence[AlgorithmDescriptor]:
        return [self.describe(key) for key in ALGORITHMS]

    def describe(self, key: str) -> AlgorithmDescriptor:
        algorithm = self.resolve(key)
        equations = getattr(algorithm, "equations", ())
        return AlgorithmDescriptor(
            key=algorithm.key,
            name=algorithm.name,
            description=algorithm.description,
            version=algorithm.version,
            analyzable=callable(getattr(algorithm, "analyze", None)),
            equations=tuple(Equation(label, latex) for label, latex in equations),
            parameters_schema=self._adapters[algorithm.key].json_schema(),
            defaults=to_json(algorithm.parameters_type()),
        )

    def resolve(self, key: str) -> type[Algorithm[Any]]:
        try:
            return ALGORITHMS[key]
        except KeyError:
            raise UnknownAlgorithmError(f"Unknown algorithm {key!r}") from None

    def parse_parameters(self, key: str, raw: Mapping[str, JsonValue]) -> AlgorithmParameters:
        parameters_type = self.resolve(key).parameters_type
        # Pydantic silently drops unknown keys on stdlib dataclasses; a typo'd
        # parameter would otherwise run the backtest with its default.
        unknown = raw.keys() - {field.name for field in fields(parameters_type)}
        if unknown:
            raise InvalidParametersError(
                f"Unknown parameters for {key}: {', '.join(sorted(unknown))}"
            )
        try:
            return self._adapters[key].validate_python(dict(raw))
        except ValidationError as error:
            raise InvalidParametersError(_describe(error)) from error

    def fingerprint(self, key: str, parameters: AlgorithmParameters) -> str:
        """The identity of this algorithm under this exact configuration."""
        return fingerprint(key, self.resolve(key).version, parameters)


def _describe(error: ValidationError) -> str:
    """One line per problem, e.g. "prior: lookback_bars must be at least 3"."""
    problems = []
    for item in error.errors(include_url=False):
        location = ".".join(str(part) for part in item["loc"])
        message = item["msg"].removeprefix("Value error, ")
        problems.append(f"{location}: {message}" if location else message)
    return "\n".join(problems)
