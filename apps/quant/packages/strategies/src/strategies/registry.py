"""Server-side lookup of strategies: by key, with parameter validation and fingerprints.

The strategies are portable (they run inside QuantConnect too), so validation with
pydantic lives here, and this module is left out of the QuantConnect upload.
"""

from collections.abc import Mapping, Sequence
from dataclasses import fields
from typing import Any

from pydantic import TypeAdapter, ValidationError

from domain.errors import InvalidRequestError
from domain.json_types import JsonObject, JsonValue

from .fingerprint import fingerprint
from .interface import Strategy, StrategyParameters
from .plugin import discover_strategies


class UnknownStrategyError(InvalidRequestError):
    """A request names a strategy that doesn't exist (422)."""


class InvalidParametersError(InvalidRequestError):
    pass


class StrategyRegistry:
    """Every discovered strategy, by key."""

    def __init__(self, strategies: Mapping[str, type[Strategy[Any]]] | None = None) -> None:
        self._strategies = discover_strategies() if strategies is None else strategies
        self._adapters: Mapping[str, TypeAdapter[StrategyParameters]] = {
            key: TypeAdapter(strategy.parameters_type) for key, strategy in self._strategies.items()
        }

    def strategy_keys(self) -> Sequence[str]:
        return list(self._strategies)

    def get(self, key: str) -> type[Strategy[Any]]:
        try:
            return self._strategies[key]
        except KeyError:
            raise UnknownStrategyError(f"Unknown strategy {key!r}") from None

    def parameters_schema(self, key: str) -> JsonObject:
        self.get(key)
        return self._adapters[key].json_schema()

    def validate_parameters(self, key: str, raw: Mapping[str, JsonValue]) -> StrategyParameters:
        parameters_type = self.get(key).parameters_type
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

    def fingerprint(self, key: str, parameters: StrategyParameters) -> str:
        """The identity of this strategy under this exact configuration."""
        return fingerprint(key, self.get(key).version, parameters)


def _describe(error: ValidationError) -> str:
    """One line per problem, e.g. "prior: lookback_bars must be at least 3"."""
    problems = []
    for item in error.errors(include_url=False):
        location = ".".join(str(part) for part in item["loc"])
        message = item["msg"].removeprefix("Value error, ")
        problems.append(f"{location}: {message}" if location else message)
    return "\n".join(problems)
