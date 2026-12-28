"""Builds the file set uploaded to a QuantConnect project for one run."""

import json
from collections.abc import Mapping
from pathlib import Path
from types import MappingProxyType

import inference
import market_types
import plugin_framework
import pricing
import strategies
from backtest_worker.modules.backtesters.types import BacktestSpec
from strategies.serialization import to_json

_RUNTIME_MAIN = Path(__file__).parent / "runtime" / "main.py"
# Everything strategies import at runtime. These packages must stay stdlib + numpy and
# Python 3.11-compatible (see their pyproject target versions).
_PORTABLE_PACKAGES = (market_types, plugin_framework, strategies, pricing, inference)
# Server-side only (pydantic, Python 3.12 syntax); nothing uploaded imports them.
_SERVER_ONLY = frozenset({"market_types/json_types.py", "strategies/registry.py"})


def build_bundle(spec: BacktestSpec) -> Mapping[str, str]:
    """Project-relative path -> file content.

    The portable code keeps its import paths (``market_types.*``, ``plugin_framework``,
    ``strategies.*``, ``pricing.*``, ``inference.*``), so strategies run unchanged;
    ``main.py`` hosts them and ``run_config.py`` pins this run's inputs.
    """
    files = {
        "main.py": _RUNTIME_MAIN.read_text(),
        "run_config.py": _render_run_config(spec),
    }
    for package in _PORTABLE_PACKAGES:
        package_dir = Path(package.__file__).parent  # type: ignore[arg-type]
        for path in sorted(package_dir.rglob("*.py")):
            relative = path.relative_to(package_dir.parent).as_posix()
            if relative not in _SERVER_ONLY:
                files[relative] = path.read_text()
    return MappingProxyType(files)


def _render_run_config(spec: BacktestSpec) -> str:
    run = {
        "strategy": spec.strategy_key,
        "parameters": to_json(spec.parameters),
        "start": spec.start.isoformat(),
        "end": spec.end.isoformat(),
        "initial_cash": spec.initial_cash,
    }
    literal = repr(json.dumps(run, sort_keys=True))
    header = '"""Generated for one run; do not edit."""'
    return f"{header}\n\nimport json\n\nRUN = json.loads({literal})\n"
