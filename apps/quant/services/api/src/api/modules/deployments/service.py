from collections.abc import Sequence
from datetime import UTC, datetime

from api.modules.configuration.service import ConfigurationService
from api.modules.users.models import UserId
from database.interface import TransactionScope
from deployment_jobs.errors import DeploymentFinishedError, DeploymentNotFoundError
from deployment_jobs.models import (
    AccountMode,
    Deployment,
    DeploymentDetail,
    DeploymentId,
    DeploymentStatus,
)
from deployment_jobs.repository import DeploymentRepository
from domain.errors import InvalidRequestError
from domain.plugins import VendorKey
from historical_data.manager import HistoricalSources
from strategies.registry import StrategyRegistry
from strategies.serialization import to_json

from .schemas import DeploymentCreate


class LiveTradingUnavailableError(InvalidRequestError):
    pass


class DeploymentService:
    """Records deployments and stop requests. The trading engine runs them: its workers
    claim pending deployments from the database, so nothing trades in the API."""

    def __init__(
        self,
        repository: TransactionScope[DeploymentRepository],
        configuration: ConfigurationService,
        historical_sources: HistoricalSources,
        strategies: StrategyRegistry,
    ) -> None:
        self._repository = repository
        self._configuration = configuration
        self._historical_sources = historical_sources
        self._strategies = strategies

    async def create(self, request: DeploymentCreate, created_by: UserId) -> Deployment:
        """Validate the strategy and its data, then queue the deployment."""
        if request.account_mode is AccountMode.LIVE:
            raise LiveTradingUnavailableError(
                "Live deployments aren't available yet: they need the trading engine's safeguards"
            )
        parameters = self._strategies.validate_parameters(request.strategy, request.parameters)
        chains = self._historical_sources.chains(VendorKey(request.data_source))
        if request.start_date is not None and request.end_date is not None:
            chains.coverage.require(
                parameters.underlying, request.start_date, request.end_date, chains.name
            )
        configuration = await self._configuration.get()
        async with self._repository() as repository:
            return await repository.add(
                Deployment(
                    created_by_id=created_by,
                    strategy_key=request.strategy,
                    parameters=to_json(parameters),
                    account_mode=request.account_mode,
                    data_source=request.data_source,
                    broker=request.broker,
                    start_date=request.start_date,
                    end_date=request.end_date,
                    status=DeploymentStatus.PENDING,
                    initial_cash=request.initial_cash or configuration.default_initial_cash,
                )
            )

    async def stop(self, deployment_id: DeploymentId) -> Deployment:
        """Stop a pending deployment now; ask the engine running one to stop it."""
        async with self._repository() as repository:
            deployment = await repository.get_for_update(deployment_id)
            if deployment is None:
                raise DeploymentNotFoundError(f"No deployment {deployment_id}")
            if deployment.finished:
                raise DeploymentFinishedError(
                    f"Deployment {deployment_id} already {deployment.status}"
                )
            deployment.request_stop(datetime.now(UTC))
            return deployment

    async def get(self, deployment_id: DeploymentId) -> DeploymentDetail:
        async with self._repository() as repository:
            detail = await repository.get_detail(deployment_id)
        if detail is None:
            raise DeploymentNotFoundError(f"No deployment {deployment_id}")
        return detail

    async def recent(self, limit: int, offset: int) -> Sequence[Deployment]:
        async with self._repository() as repository:
            return await repository.recent(limit, offset)
