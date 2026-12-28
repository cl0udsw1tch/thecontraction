"""Value types exchanged between the paper trading feature and brokers."""

from dataclasses import dataclass
from enum import StrEnum
from typing import NewType

from portable.strategies import StrategyParameters

DeploymentHandle = NewType("DeploymentHandle", str)
"""Opaque identifier for a deployment. Only the broker that issued it interprets it."""


class BrokerStatus(StrEnum):
    RUNNING = "running"
    STOPPED = "stopped"
    FAILED = "failed"


@dataclass(frozen=True, slots=True, kw_only=True)
class DeploymentSpec:
    name: str
    strategy_key: str
    parameters: StrategyParameters
    initial_cash: int


@dataclass(frozen=True, slots=True)
class DeploymentProgress:
    status: BrokerStatus
    error: str | None = None
