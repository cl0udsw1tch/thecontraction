from typing import Annotated

from fastapi import APIRouter, Query, status

from api.modules.users.dependencies import CurrentUser
from deployment_jobs.models import DeploymentId

from .dependencies import DeploymentServiceDep
from .schemas import DeploymentCreate, DeploymentDetailRead, DeploymentRead

router = APIRouter(prefix="/deployments", tags=["deployments"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_deployment(
    body: DeploymentCreate, user: CurrentUser, deployments: DeploymentServiceDep
) -> DeploymentRead:
    """Queue a deployment; a trading engine claims and runs it. Poll it for status."""
    return DeploymentRead.model_validate(await deployments.create(body, created_by=user.id))


@router.get("")
async def list_deployments(
    _: CurrentUser,
    deployments: DeploymentServiceDep,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[DeploymentRead]:
    found = await deployments.recent(limit, offset)
    return [DeploymentRead.model_validate(d) for d in found]


@router.get("/{deployment_id}")
async def read_deployment(
    deployment_id: DeploymentId, _: CurrentUser, deployments: DeploymentServiceDep
) -> DeploymentDetailRead:
    return DeploymentDetailRead.model_validate(await deployments.get(deployment_id))


@router.post("/{deployment_id}/stop", status_code=status.HTTP_202_ACCEPTED)
async def stop_deployment(
    deployment_id: DeploymentId, _: CurrentUser, deployments: DeploymentServiceDep
) -> DeploymentRead:
    """Stop a pending deployment now, or ask the engine running it to stop."""
    return DeploymentRead.model_validate(await deployments.stop(deployment_id))
