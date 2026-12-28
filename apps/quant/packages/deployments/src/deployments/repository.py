from collections.abc import Sequence
from datetime import datetime
from typing import Protocol

from persistence.queue import WorkerId

from .models import Deployment, DeploymentDetail, DeploymentId, DeploymentResult


class DeploymentRepository(Protocol):
    """Storage operations for deployments. Each database plugin implements this."""

    async def add(self, deployment: Deployment) -> Deployment: ...

    async def get(self, deployment_id: DeploymentId) -> Deployment | None: ...

    async def get_detail(self, deployment_id: DeploymentId) -> DeploymentDetail | None: ...

    async def get_for_update(self, deployment_id: DeploymentId) -> Deployment | None:
        """Read with an exclusive lock held until the unit of work ends, so a stop
        request and the engine's writes are serialized."""
        ...

    async def recent(self, limit: int, offset: int) -> Sequence[Deployment]: ...

    async def save_result(self, result: DeploymentResult) -> None:
        """Insert or replace the deployment's result."""
        ...

    async def next_claimable(self, now: datetime) -> Deployment | None:
        """The oldest deployment, in the account mode this repository was opened for,
        that is pending or running under a lease expired at ``now``; locked for this
        transaction and skipped by concurrent callers."""
        ...

    async def get_claimed(self, deployment_id: DeploymentId, worker: WorkerId) -> Deployment | None:
        """The deployment, locked, while ``worker`` holds its claim."""
        ...
