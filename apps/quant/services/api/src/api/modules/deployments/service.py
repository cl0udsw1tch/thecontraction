import logging
from collections.abc import Sequence

from api.modules.brokers.manager import Brokers
from api.modules.brokers.types import DeploymentSpec
from api.modules.configuration.service import ConfigurationService
from api.modules.users.models import UserId
from persistence.db.interface import TransactionScope
from portable.strategies.registry import StrategyRegistry
from portable.strategies.serialization import to_json

from .errors import (
    BrokerNotConfiguredError,
    DeploymentNotFoundError,
    DeploymentNotRunningError,
)
from .models import Deployment, DeploymentId, DeploymentStatus
from .repository import DeploymentRepository
from .schemas import DeploymentCreate

logger = logging.getLogger(__name__)


class DeploymentService:
    def __init__(
        self,
        repository: TransactionScope[DeploymentRepository],
        configuration: ConfigurationService,
        brokers: Brokers,
        strategies: StrategyRegistry,
    ) -> None:
        self._repository = repository
        self._configuration = configuration
        self._brokers = brokers
        self._strategies = strategies

    async def create(self, request: DeploymentCreate, created_by: UserId) -> Deployment:
        """Validate and record a deployment. Call ``deploy`` afterwards to start it."""
        parameters = self._strategies.validate_parameters(request.strategy, request.parameters)
        configuration = await self._configuration.get()
        async with self._repository() as repository:
            vendor = configuration.paper_trading_vendor
            if vendor is None:
                raise BrokerNotConfiguredError("No paper trading vendor is configured")
            self._brokers.get(vendor)
            deployment = Deployment(
                created_by_id=created_by,
                strategy_key=request.strategy,
                parameters=to_json(parameters),
                vendor=vendor,
                status=DeploymentStatus.PENDING,
                initial_cash=request.initial_cash or configuration.default_initial_cash,
            )
            return await repository.add(deployment)

    async def deploy(self, deployment_id: DeploymentId) -> None:
        """Start a pending deployment on its broker. Runs in the background after the response."""
        try:
            async with self._repository() as repository:
                deployment = await _require(repository, deployment_id)
                broker = self._brokers.get(deployment.vendor)
                spec = DeploymentSpec(
                    name=f"{deployment.strategy_key}-{deployment.id}",
                    strategy_key=deployment.strategy_key,
                    parameters=self._strategies.validate_parameters(
                        deployment.strategy_key, deployment.parameters
                    ),
                    initial_cash=deployment.initial_cash,
                )
            handle = await broker.deploy(spec)
            async with self._repository() as repository:
                (await _require(repository, deployment_id)).mark_running(handle)
        except Exception as error:
            # Background task boundary: nothing above us would record the failure.
            logger.exception("Deployment %s failed to deploy", deployment_id)
            async with self._repository() as repository:
                (await _require(repository, deployment_id)).mark_failed(str(error))

    async def stop(self, deployment_id: DeploymentId) -> Deployment:
        # Claim the stop under a row lock in a short transaction (RUNNING -> STOPPING).
        # Only the request that wins the claim calls the broker, so two concurrent
        # stops can't both act, and no lock is held across the network call.
        async with self._repository() as repository:
            deployment = await repository.get_for_update(deployment_id)
            if deployment is None:
                raise DeploymentNotFoundError(f"No deployment {deployment_id}")
            handle = deployment.begin_stopping()
            if handle is None:
                raise DeploymentNotRunningError(f"Session {deployment_id} is not running")
            broker = self._brokers.get(deployment.vendor)
        try:
            await broker.stop(handle)
        except Exception as error:
            async with self._repository() as repository:
                (await _require(repository, deployment_id)).abort_stopping(str(error))
            raise
        async with self._repository() as repository:
            deployment = await _require(repository, deployment_id)
            deployment.mark_stopped()
        return deployment

    async def get(self, deployment_id: DeploymentId) -> Deployment:
        async with self._repository() as repository:
            return await _require(repository, deployment_id)

    async def recent(self, limit: int, offset: int) -> Sequence[Deployment]:
        async with self._repository() as repository:
            return await repository.recent(limit, offset)


async def _require(repository: DeploymentRepository, deployment_id: DeploymentId) -> Deployment:
    deployment = await repository.get(deployment_id)
    if deployment is None:
        raise DeploymentNotFoundError(f"No deployment {deployment_id}")
    return deployment
