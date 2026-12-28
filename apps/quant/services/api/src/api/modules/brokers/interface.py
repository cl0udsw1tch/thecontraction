"""The broker contract: runs an algorithm against a broker account (paper for now).

A broker plugin is a subpackage of ``brokers`` exposing ``PLUGIN: BrokerPlugin``. A
plugin without a ``factory`` is planned: listed so the UI can show it as coming.
"""

from collections.abc import Callable
from contextlib import AsyncExitStack
from dataclasses import dataclass
from typing import Protocol

from core.plugins import Plugin

from .types import DeploymentHandle, DeploymentProgress, DeploymentSpec


class Broker(Protocol):
    async def deploy(self, spec: DeploymentSpec) -> DeploymentHandle: ...

    async def status(self, handle: DeploymentHandle) -> DeploymentProgress: ...

    async def stop(self, handle: DeploymentHandle) -> None: ...


@dataclass(frozen=True, slots=True)
class BrokerContext:
    """What broker factories receive from the app."""

    resources: AsyncExitStack  # Register clients here so they close on shutdown.


@dataclass(frozen=True, slots=True, kw_only=True)
class BrokerPlugin(Plugin):
    factory: Callable[[BrokerContext], Broker] | None = None  # None: planned.
