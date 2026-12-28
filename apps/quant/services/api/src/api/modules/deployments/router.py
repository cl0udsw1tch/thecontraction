from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Query, status

from api.modules.users.dependencies import CurrentUser

from .dependencies import DeploymentServiceDep
from .models import DeploymentId
from .schemas import DeploymentCreate, DeploymentRead

router = APIRouter(prefix="/deployments", tags=["deployments"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
async def create_deployment(
    body: DeploymentCreate,
    user: CurrentUser,
    deployments: DeploymentServiceDep,
    background: BackgroundTasks,
) -> DeploymentRead:
    deployment = await deployments.create(body, created_by=user.id)
    background.add_task(deployments.deploy, deployment.id)
    return DeploymentRead.model_validate(deployment)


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
) -> DeploymentRead:
    return DeploymentRead.model_validate(await deployments.get(deployment_id))


@router.post("/{deployment_id}/stop")
async def stop_deployment(
    deployment_id: DeploymentId, _: CurrentUser, deployments: DeploymentServiceDep
) -> DeploymentRead:
    return DeploymentRead.model_validate(await deployments.stop(deployment_id))
