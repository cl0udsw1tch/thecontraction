import asyncio
import re
from collections import defaultdict
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Final, Self, override

from backtest_worker.modules.backtesters.interface import Backtester
from backtest_worker.modules.backtesters.types import (
    BacktestProgress,
    BacktestResult,
    BacktestSpec,
    EquityPoint,
    Fill,
    RunHandle,
    RunStatus,
    Statistics,
)
from domain.errors import VendorRequestError

from .bundle import build_bundle
from .client import QuantConnectClient
from .schemas import Backtest, CompileResponse

_COMPILE_POLL_SECONDS: Final = 2.0
_COMPILE_MAX_POLLS: Final = 90
_ORDERS_PAGE_SIZE: Final = 99  # The API requires end - start < 100.
_FILLED: Final = 3  # LEAN OrderStatus.Filled
_EQUITY_CHART: Final = "Strategy Equity"
_EQUITY_SERIES: Final = "Equity"

# QuantConnect statistic names for the headline metrics in ``Statistics``.
_HEADLINE_STATISTICS: Final[Mapping[str, str]] = {
    "total_return": "Net Profit",
    "cagr": "Compounding Annual Return",
    "sharpe_ratio": "Sharpe Ratio",
    "sortino_ratio": "Sortino Ratio",
    "max_drawdown": "Drawdown",
    "win_rate": "Win Rate",
    "total_orders": "Total Orders",
}


@dataclass(frozen=True, slots=True)
class _Handle:
    project_id: int
    backtest_id: str

    def encode(self) -> RunHandle:
        return RunHandle(f"{self.project_id}:{self.backtest_id}")

    @classmethod
    def decode(cls, handle: RunHandle) -> Self:
        project_id, _, backtest_id = handle.partition(":")
        return cls(int(project_id), backtest_id)


class QuantConnectBacktester(Backtester):
    """Runs strategies in QuantConnect's cloud, one project per strategy."""

    def __init__(self, client: QuantConnectClient) -> None:
        self._client = client
        self._project_locks: defaultdict[str, asyncio.Lock] = defaultdict(asyncio.Lock)

    @property
    @override
    def resumable(self) -> bool:
        return True  # Runs live in QuantConnect's cloud.

    @override
    def validate(self, spec: BacktestSpec) -> None:
        """Nothing to check up front: QuantConnect validates symbols and dates when it runs."""

    @override
    async def submit(self, spec: BacktestSpec) -> RunHandle:
        project_name = f"bayes-broker/{spec.strategy_key}"
        # Runs of one algorithm share a project, and each run rewrites run_config.py.
        # Hold the lock from upload until compile snapshots the files so a concurrent
        # submission can't swap in its config first. (Process-local: a multi-worker
        # deployment would need a distributed lock or a project per run.)
        async with self._project_locks[project_name]:
            project_id = await self._project_id(project_name)
            await self._sync_files(project_id, build_bundle(spec))
            compile_id = await self._compile(project_id)
        backtest = await self._client.create_backtest(project_id, compile_id, spec.name)
        return _Handle(project_id, backtest.backtest_id).encode()

    @override
    async def progress(self, handle: RunHandle) -> BacktestProgress:
        ref = _Handle.decode(handle)
        backtest = await self._client.read_backtest(ref.project_id, ref.backtest_id)
        if backtest.error or backtest.stacktrace:
            return BacktestProgress(RunStatus.FAILED, backtest.progress, _failure(backtest))
        if backtest.completed:
            return BacktestProgress(RunStatus.COMPLETED, 1.0)
        return BacktestProgress(RunStatus.RUNNING, backtest.progress)

    @override
    async def result(self, handle: RunHandle) -> BacktestResult:
        ref = _Handle.decode(handle)
        backtest = await self._client.read_backtest(ref.project_id, ref.backtest_id)
        return BacktestResult(
            statistics=_statistics(backtest.statistics),
            equity_curve=await self._equity_curve(ref),
            fills=await self._fills(ref),
        )

    async def _project_id(self, name: str) -> int:
        existing = next((p for p in await self._client.list_projects() if p.name == name), None)
        project = existing or await self._client.create_project(name)
        return project.project_id

    async def _sync_files(self, project_id: int, files: Mapping[str, str]) -> None:
        existing = {f.name for f in await self._client.list_files(project_id)}
        for name, content in files.items():
            if name in existing:
                await self._client.update_file(project_id, name, content)
            else:
                await self._client.create_file(project_id, name, content)

    async def _compile(self, project_id: int) -> str:
        compiled = await self._client.create_compile(project_id)
        for _ in range(_COMPILE_MAX_POLLS):
            if compiled.state != "InQueue":
                break
            await asyncio.sleep(_COMPILE_POLL_SECONDS)
            compiled = await self._client.read_compile(project_id, compiled.compile_id)
        return _require_build_success(compiled)

    async def _equity_curve(self, ref: _Handle) -> tuple[EquityPoint, ...]:
        chart = await self._client.read_chart(ref.project_id, ref.backtest_id, _EQUITY_CHART)
        series = chart.series.get(_EQUITY_SERIES)
        if series is None:
            return ()
        return tuple(
            EquityPoint(datetime.fromtimestamp(time, UTC), close)
            for time, _open, _high, _low, close in series.values
        )

    async def _fills(self, ref: _Handle) -> tuple[Fill, ...]:
        fills: list[Fill] = []
        start = 0
        while True:
            page = await self._client.read_orders(
                ref.project_id, ref.backtest_id, start, start + _ORDERS_PAGE_SIZE
            )
            fills.extend(
                Fill(order.time, order.symbol.value, order.quantity, order.price)
                for order in page.orders
                if order.status == _FILLED
            )
            start += _ORDERS_PAGE_SIZE
            if not page.orders or start >= page.length:
                return tuple(fills)


def _require_build_success(compiled: CompileResponse) -> str:
    if compiled.state == "BuildSuccess":
        return compiled.compile_id
    if compiled.state == "InQueue":
        raise VendorRequestError("QuantConnect compile timed out")
    raise VendorRequestError("QuantConnect compile failed: " + "\n".join(compiled.logs))


def _failure(backtest: Backtest) -> str:
    return "\n".join(part for part in (backtest.error, backtest.stacktrace) if part)


def _statistics(raw: Mapping[str, str]) -> Statistics:
    def number(field: str) -> float | None:
        return _parse_number(raw.get(_HEADLINE_STATISTICS[field]))

    total_orders = number("total_orders")
    headline_names = set(_HEADLINE_STATISTICS.values())
    return Statistics(
        total_return=number("total_return"),
        cagr=number("cagr"),
        sharpe_ratio=number("sharpe_ratio"),
        sortino_ratio=number("sortino_ratio"),
        max_drawdown=number("max_drawdown"),
        win_rate=number("win_rate"),
        total_orders=None if total_orders is None else int(total_orders),
        extra={name: value for name, value in raw.items() if name not in headline_names},
    )


def _parse_number(value: str | None) -> float | None:
    """QuantConnect formats statistics for display: "12.3%", "$1,234.50", "-0.8"."""
    if value is None:
        return None
    cleaned = re.sub(r"[$,\s]", "", value)
    is_percent = cleaned.endswith("%")
    try:
        number = float(cleaned.removesuffix("%"))
    except ValueError:
        return None
    return number / 100 if is_percent else number
