from collections.abc import Sequence
from typing import Protocol

from .models import Deployment, DeploymentId


class DeploymentRepository(Protocol):
    """Storage operations for deployments. Each database plugin implements this."""

    async def add(self, deployment: Deployment) -> Deployment: ...

    async def get(self, deployment_id: DeploymentId) -> Deployment | None: ...

    async def get_for_update(self, deployment_id: DeploymentId) -> Deployment | None:
        """Read with an exclusive lock held until the unit of work ends, so concurrent
        stop requests for one deployment are serialized."""
        ...

    async def recent(self, limit: int, offset: int) -> Sequence[Deployment]: ...
