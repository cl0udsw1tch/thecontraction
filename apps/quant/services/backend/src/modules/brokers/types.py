"""Value types exchanged between the paper trading feature and brokers."""

from dataclasses import dataclass
from enum import StrEnum
from typing import NewType

from modules.algorithms import AlgorithmParameters

DeploymentHandle = NewType("DeploymentHandle", str)
"""Opaque identifier for a deployment. Only the broker that issued it interprets it."""


class DeploymentStatus(StrEnum):
    RUNNING = "running"
    STOPPED = "stopped"
    FAILED = "failed"


@dataclass(frozen=True, slots=True, kw_only=True)
class DeploymentSpec:
    name: str
    algorithm_key: str
    parameters: AlgorithmParameters
    initial_cash: int


@dataclass(frozen=True, slots=True)
class DeploymentProgress:
    status: DeploymentStatus
    error: str | None = None
