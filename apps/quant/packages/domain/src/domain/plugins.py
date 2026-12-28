"""Plugin discovery shared by every extensible component.

A component (``database``, ``object_store``, ``auth``, ``historical_data``,
``live_data``, ``backtesters``, ``brokers``, ...) defines its contract in ``interface.py``
and a ``manager.py`` that builds the configured implementation. Each implementation is
a subpackage exposing a module-level ``PLUGIN``, so adding one means adding a package;
nothing central needs editing.
"""

from __future__ import annotations

import importlib
import pkgutil
from collections.abc import Mapping
from dataclasses import dataclass
from types import MappingProxyType, ModuleType
from typing import NewType, TypeVar

VendorKey = NewType("VendorKey", str)
"""A vendor plugin's key, e.g. ``quantconnect``. Stored with runs and configuration."""


@dataclass(frozen=True, slots=True)
class VendorOption:
    """A vendor offered for a role (backtests, paper trading, history); planned vendors
    are listed with ``implemented=False`` so the UI can show what's coming."""

    key: VendorKey
    name: str
    implemented: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class Plugin:
    key: str  # Unique within its component; settings select a plugin by key.
    name: str  # Human-readable.


class PluginNotFoundError(LookupError):
    def __init__(self, component: str, key: str, available: Mapping[str, Plugin]) -> None:
        options = ", ".join(sorted(available)) or "none"
        super().__init__(f"No {component} plugin {key!r} (available: {options})")


# A TypeVar rather than PEP 695 syntax: plugin components such as ``pricing`` are bundled
# into vendor runtimes that run Python 3.11.
P = TypeVar("P", bound="Plugin")


def discover(package: ModuleType, plugin_type: type[P]) -> Mapping[str, P]:
    """Import each subpackage of ``package`` and collect its ``PLUGIN``."""
    found: dict[str, P] = {}
    for module in pkgutil.iter_modules(package.__path__):
        if not module.ispkg:
            continue
        name = f"{package.__name__}.{module.name}"
        plugin = getattr(importlib.import_module(name), "PLUGIN", None)
        if plugin is None:
            continue
        if not isinstance(plugin, plugin_type):
            raise TypeError(f"{name}.PLUGIN is not a {plugin_type.__name__}")
        if plugin.key in found:
            raise ValueError(f"Duplicate {package.__name__} plugin key {plugin.key!r}")
        found[plugin.key] = plugin
    return MappingProxyType(found)


def select(plugins: Mapping[str, P], key: str, component: str) -> P:
    try:
        return plugins[key]
    except KeyError:
        raise PluginNotFoundError(component, key, plugins) from None
