"""Builds the file set uploaded to a QuantConnect project for one run."""

import json
from collections.abc import Mapping
from pathlib import Path
from types import MappingProxyType

import bayes_broker
from bayes_broker.algorithms.serialization import to_json
from bayes_broker.vendors.types import BacktestSpec

_PACKAGE_ROOT = Path(bayes_broker.__file__).parent
_RUNTIME_MAIN = Path(__file__).parent / "runtime" / "main.py"
# Everything algorithms import at runtime. These must stay stdlib + numpy and
# Python 3.11-compatible (see pyproject's per-file target versions).
_PORTABLE_PACKAGES = ("algorithms", "inference", "pricing")
_PORTABLE_MODULES = ("plugins.py",)


def build_bundle(spec: BacktestSpec) -> Mapping[str, str]:
    """Project-relative path -> file content.

    The portable packages keep their import paths, so algorithms run unchanged;
    ``main.py`` hosts them and ``run_config.py`` pins this run's inputs.
    """
    files = {
        "main.py": _RUNTIME_MAIN.read_text(),
        "run_config.py": _render_run_config(spec),
        "bayes_broker/__init__.py": (_PACKAGE_ROOT / "__init__.py").read_text(),
    }
    for module in _PORTABLE_MODULES:
        files[f"bayes_broker/{module}"] = (_PACKAGE_ROOT / module).read_text()
    for package in _PORTABLE_PACKAGES:
        for path in sorted((_PACKAGE_ROOT / package).rglob("*.py")):
            relative = path.relative_to(_PACKAGE_ROOT).as_posix()
            files[f"bayes_broker/{relative}"] = path.read_text()
    return MappingProxyType(files)


def _render_run_config(spec: BacktestSpec) -> str:
    run = {
        "algorithm": spec.algorithm_key,
        "parameters": to_json(spec.parameters),
        "start": spec.start.isoformat(),
        "end": spec.end.isoformat(),
        "initial_cash": spec.initial_cash,
    }
    literal = repr(json.dumps(run, sort_keys=True))
    header = '"""Generated for one run; do not edit."""'
    return f"{header}\n\nimport json\n\nRUN = json.loads({literal})\n"
