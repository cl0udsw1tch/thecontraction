import logging
from collections.abc import Sequence

from bayes_broker.algorithm_catalog.service import AlgorithmCatalog
from bayes_broker.algorithms.serialization import to_json
from bayes_broker.db.interface import UnitOfWork, UnitOfWorkFactory
from bayes_broker.users.models import UserId
from bayes_broker.vendors.manager import VendorManager
from bayes_broker.vendors.types import PaperTradingSpec

from .errors import (
    PaperTradingNotConfiguredError,
    PaperTradingSessionNotFoundError,
    SessionNotRunningError,
)
from .models import PaperTradingSession, PaperTradingSessionId, PaperTradingStatus
from .schemas import PaperTradingSessionCreate

logger = logging.getLogger(__name__)


class PaperTradingService:
    def __init__(
        self,
        unit_of_work: UnitOfWorkFactory,
        vendors: VendorManager,
        algorithms: AlgorithmCatalog,
    ) -> None:
        self._unit_of_work = unit_of_work
        self._vendors = vendors
        self._algorithms = algorithms

    async def create(
        self, request: PaperTradingSessionCreate, created_by: UserId
    ) -> PaperTradingSession:
        """Validate and record a session. Call ``deploy`` afterwards to start it."""
        parameters = self._algorithms.parse_parameters(request.algorithm, request.parameters)
        async with self._unit_of_work() as uow:
            configuration = await uow.configuration.get()
            vendor = configuration.paper_trading_vendor
            if vendor is None:
                raise PaperTradingNotConfiguredError("No paper trading vendor is configured")
            self._vendors.paper_trading_engine(vendor)
            trading_session = PaperTradingSession(
                created_by_id=created_by,
                algorithm_key=request.algorithm,
                parameters=to_json(parameters),
                vendor=vendor,
                status=PaperTradingStatus.PENDING,
                initial_cash=request.initial_cash or configuration.default_initial_cash,
            )
            return await uow.paper_trading.add(trading_session)

    async def deploy(self, session_id: PaperTradingSessionId) -> None:
        """Start a pending session on its broker. Runs in the background after the response."""
        try:
            async with self._unit_of_work() as uow:
                trading_session = await _require(uow, session_id)
                engine = self._vendors.paper_trading_engine(trading_session.vendor)
                spec = PaperTradingSpec(
                    name=f"{trading_session.algorithm_key}-{trading_session.id}",
                    algorithm_key=trading_session.algorithm_key,
                    parameters=self._algorithms.parse_parameters(
                        trading_session.algorithm_key, trading_session.parameters
                    ),
                    initial_cash=trading_session.initial_cash,
                )
            handle = await engine.deploy(spec)
            async with self._unit_of_work() as uow:
                (await _require(uow, session_id)).mark_running(handle)
        except Exception as error:
            # Background task boundary: nothing above us would record the failure.
            logger.exception("Paper trading session %s failed to deploy", session_id)
            async with self._unit_of_work() as uow:
                (await _require(uow, session_id)).mark_failed(str(error))

    async def stop(self, session_id: PaperTradingSessionId) -> PaperTradingSession:
        # Claim the stop under a row lock in a short transaction (RUNNING -> STOPPING).
        # Only the request that wins the claim calls the broker, so two concurrent
        # stops can't both act, and no lock is held across the network call.
        async with self._unit_of_work() as uow:
            trading_session = await uow.paper_trading.get_for_update(session_id)
            if trading_session is None:
                raise PaperTradingSessionNotFoundError(f"No paper trading session {session_id}")
            handle = trading_session.begin_stopping()
            if handle is None:
                raise SessionNotRunningError(f"Session {session_id} is not running")
            engine = self._vendors.paper_trading_engine(trading_session.vendor)
        try:
            await engine.stop(handle)
        except Exception as error:
            async with self._unit_of_work() as uow:
                (await _require(uow, session_id)).abort_stopping(str(error))
            raise
        async with self._unit_of_work() as uow:
            trading_session = await _require(uow, session_id)
            trading_session.mark_stopped()
        return trading_session

    async def get(self, session_id: PaperTradingSessionId) -> PaperTradingSession:
        async with self._unit_of_work() as uow:
            return await _require(uow, session_id)

    async def recent(self, limit: int, offset: int) -> Sequence[PaperTradingSession]:
        async with self._unit_of_work() as uow:
            return await uow.paper_trading.recent(limit, offset)


async def _require(uow: UnitOfWork, session_id: PaperTradingSessionId) -> PaperTradingSession:
    trading_session = await uow.paper_trading.get(session_id)
    if trading_session is None:
        raise PaperTradingSessionNotFoundError(f"No paper trading session {session_id}")
    return trading_session
