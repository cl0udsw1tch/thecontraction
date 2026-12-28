"""Work queues in the database: rows that workers claim under a renewable lease.

The API writes a row in a waiting state; workers claim the oldest claimable row (for
Postgres, ``SELECT … FOR UPDATE SKIP LOCKED``, so concurrent workers never get the same
one) and hold it under a lease they renew while they work. If a worker dies its lease
lapses and another worker claims the row again; a row claimed ``max_attempts`` times
without finishing is failed as abandoned.

Every write goes through ``LeasedWorker.update``, which re-reads the row locked and only
if this worker still holds it. A worker that stalled past its lease (and lost the row
to another) gets ``ClaimLostError`` and drops the work instead of writing twice.
"""

import asyncio
import contextlib
import logging
from abc import ABC, abstractmethod
from collections.abc import Callable, Hashable
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Any, NewType, Protocol

from .db.interface import TransactionScope

logger = logging.getLogger(__name__)

WorkerId = NewType("WorkerId", str)


class Claimable(Protocol):
    """A queued row. Finishing it (however it ends) must clear its claim."""

    @property
    def id(self) -> Hashable: ...

    @property
    def attempts(self) -> int: ...

    def claim(self, worker: WorkerId, lease: timedelta, now: datetime) -> None: ...

    def renew(self, lease: timedelta, now: datetime) -> None: ...

    def release(self) -> None:
        """Back to the queue (the worker is shutting down), not counting the attempt."""
        ...

    def mark_failed(self, error: str) -> None: ...


class ClaimRepository[T: Claimable](Protocol):
    async def next_claimable(self, now: datetime) -> T | None:
        """The oldest row waiting, or held under a lease expired at ``now``, locked for
        this transaction and skipped by concurrent callers."""
        ...

    async def get_claimed(self, item_id: Any, worker: WorkerId) -> T | None:  # noqa: ANN401
        """The row, locked for this transaction, while ``worker`` holds its claim."""
        ...


class ClaimLostError(Exception):
    """This worker's lease on a row expired and the row moved on without it."""


@dataclass(frozen=True, slots=True, kw_only=True)
class QueueOptions:
    worker_id: WorkerId
    lease: timedelta  # Renewed every third of it.
    queue_poll: timedelta  # Wait between looks at an empty queue.
    max_attempts: int
    concurrency: int  # Rows worked on at once.


class LeasedWorker[T: Claimable](ABC):
    """Claims rows and works on each under a lease. Subclasses implement ``execute``
    and write only through ``update``."""

    def __init__(
        self,
        items: TransactionScope[ClaimRepository[T]],
        options: QueueOptions,
        *,
        clock: Callable[[], datetime] = lambda: datetime.now(UTC),
    ) -> None:
        self._items = items
        self._queue = options
        self._now = clock

    @abstractmethod
    async def execute(self, item: T) -> None:
        """Work on a claimed row until it's finished. Raise ``ClaimLostError`` (from
        ``update``) to drop it; other exceptions fail it."""

    async def serve(self, stop: asyncio.Event, *, drain: bool = False) -> None:
        """Claim and work until ``stop`` is set, ``concurrency`` rows at a time. With
        ``drain``, return once nothing is left to claim instead of waiting."""
        async with asyncio.TaskGroup() as slots:
            for _ in range(self._queue.concurrency):
                slots.create_task(self._slot(stop, drain=drain))

    async def claim(self) -> T | None:
        """Claim the oldest claimable row, or ``None`` if there is none."""
        while True:
            async with self._items() as items:
                now = self._now()
                item = await items.next_claimable(now)
                if item is None:
                    return None
                if item.attempts >= self._queue.max_attempts:
                    item.mark_failed(
                        f"Abandoned: {item.attempts} workers' claims expired before it finished"
                    )
                    continue
                item.claim(self._queue.worker_id, self._queue.lease, now)
                return item

    async def process(self, item: T, stop: asyncio.Event | None = None) -> None:
        """Execute a claimed row while renewing its lease. If the lease is lost the work
        is dropped; if ``stop`` is set first, the row goes back to the queue."""
        work = asyncio.create_task(self._execute(item), name=f"work on {item.id}")
        keeper = asyncio.create_task(self._keep_claim(item.id), name=f"lease on {item.id}")
        stopping = asyncio.create_task((stop or asyncio.Event()).wait())
        try:
            await asyncio.wait({work, keeper, stopping}, return_when=asyncio.FIRST_COMPLETED)
            if not work.done():
                work.cancel()
                with contextlib.suppress(asyncio.CancelledError):
                    await work
                if stopping.done():
                    await self._release(item.id)
                else:
                    logger.warning("Lost the claim on %s; another worker has it", item.id)
            elif isinstance(work.exception(), ClaimLostError):
                logger.warning("Lost the claim on %s; another worker has it", item.id)
        finally:
            for task in (keeper, stopping):
                task.cancel()
            await asyncio.gather(keeper, stopping, return_exceptions=True)

    async def update(self, item_id: object, change: Callable[[T], None]) -> None:
        """Apply ``change`` to the row in its own transaction, if this worker still
        holds it; ``ClaimLostError`` otherwise."""
        async with self._items() as items:
            change(await self.claimed(items, item_id))

    async def claimed(self, items: ClaimRepository[T], item_id: object) -> T:
        """The row, locked, from an open transaction, if this worker still holds it."""
        item = await items.get_claimed(item_id, self._queue.worker_id)
        if item is None:
            raise ClaimLostError(f"{item_id} is no longer claimed by this worker")
        return item

    async def _execute(self, item: T) -> None:
        try:
            await self.execute(item)
        except (ClaimLostError, asyncio.CancelledError):
            raise
        except Exception as error:
            logger.exception("Work on %s failed", item.id)
            message = str(error)
            with contextlib.suppress(ClaimLostError):
                await self.update(item.id, lambda claimed: claimed.mark_failed(message))

    async def _slot(self, stop: asyncio.Event, *, drain: bool) -> None:
        while not stop.is_set():
            item = await self.claim()
            if item is None:
                if drain:
                    return
                with contextlib.suppress(TimeoutError):
                    await asyncio.wait_for(stop.wait(), self._queue.queue_poll.total_seconds())
                continue
            logger.info("Claimed %s (attempt %d)", item.id, item.attempts)
            await self.process(item, stop)

    async def _keep_claim(self, item_id: object) -> None:
        """Renew the lease every third of its length; return once it's lost."""
        interval = self._queue.lease.total_seconds() / 3
        while True:
            await asyncio.sleep(interval)
            try:
                await self.update(item_id, self._renew)
            except ClaimLostError:
                return

    def _renew(self, item: T) -> None:
        item.renew(self._queue.lease, self._now())

    async def _release(self, item_id: object) -> None:
        with contextlib.suppress(ClaimLostError):
            await self.update(item_id, lambda item: item.release())
            logger.info("Released %s back to the queue", item_id)
