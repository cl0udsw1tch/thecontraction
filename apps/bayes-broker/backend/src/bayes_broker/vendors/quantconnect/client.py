"""Thin typed wrapper over QuantConnect's REST API v2. One method per endpoint."""

import base64
import hashlib
import time
from collections.abc import Generator, Mapping
from typing import override

import httpx
from pydantic import SecretStr, ValidationError

from bayes_broker.vendors.errors import VendorRequestError

from .schemas import (
    Backtest,
    BacktestResponse,
    Chart,
    ChartResponse,
    CompileResponse,
    Envelope,
    FilesResponse,
    OrdersResponse,
    Project,
    ProjectFile,
    ProjectsResponse,
)
from .settings import QuantConnectSettings


class _TimestampedAuth(httpx.Auth):
    """QuantConnect signs every request with sha256(token:timestamp), sent as Basic auth."""

    def __init__(self, user_id: str, api_token: SecretStr) -> None:
        self._user_id = user_id
        self._api_token = api_token

    @override
    def auth_flow(self, request: httpx.Request) -> Generator[httpx.Request, httpx.Response]:
        timestamp = str(int(time.time()))
        signature = f"{self._api_token.get_secret_value()}:{timestamp}"
        digest = hashlib.sha256(signature.encode()).hexdigest()
        credentials = base64.b64encode(f"{self._user_id}:{digest}".encode()).decode()
        request.headers["Authorization"] = f"Basic {credentials}"
        request.headers["Timestamp"] = timestamp
        yield request


class QuantConnectClient:
    def __init__(self, settings: QuantConnectSettings) -> None:
        self._organization_id = settings.organization_id
        self._http = httpx.AsyncClient(
            base_url=str(settings.base_url),
            auth=_TimestampedAuth(settings.user_id, settings.api_token),
            timeout=30.0,
        )

    async def aclose(self) -> None:
        await self._http.aclose()

    async def list_projects(self) -> list[Project]:
        return (await self._post("projects/read", {}, ProjectsResponse)).projects

    async def create_project(self, name: str) -> Project:
        payload: dict[str, object] = {"name": name, "language": "Py"}
        if self._organization_id is not None:
            payload["organizationId"] = self._organization_id
        response = await self._post("projects/create", payload, ProjectsResponse)
        if not response.projects:
            raise VendorRequestError("QuantConnect projects/create returned no project")
        return response.projects[0]

    async def list_files(self, project_id: int) -> list[ProjectFile]:
        return (await self._post("files/read", {"projectId": project_id}, FilesResponse)).files

    async def create_file(self, project_id: int, name: str, content: str) -> None:
        payload = {"projectId": project_id, "name": name, "content": content}
        await self._post("files/create", payload, Envelope)

    async def update_file(self, project_id: int, name: str, content: str) -> None:
        payload = {"projectId": project_id, "name": name, "content": content}
        await self._post("files/update", payload, Envelope)

    async def create_compile(self, project_id: int) -> CompileResponse:
        return await self._post("compile/create", {"projectId": project_id}, CompileResponse)

    async def read_compile(self, project_id: int, compile_id: str) -> CompileResponse:
        payload = {"projectId": project_id, "compileId": compile_id}
        return await self._post("compile/read", payload, CompileResponse)

    async def create_backtest(self, project_id: int, compile_id: str, name: str) -> Backtest:
        payload = {"projectId": project_id, "compileId": compile_id, "backtestName": name}
        return (await self._post("backtests/create", payload, BacktestResponse)).backtest

    async def read_backtest(self, project_id: int, backtest_id: str) -> Backtest:
        payload = {"projectId": project_id, "backtestId": backtest_id}
        return (await self._post("backtests/read", payload, BacktestResponse)).backtest

    async def read_chart(self, project_id: int, backtest_id: str, name: str) -> Chart:
        payload = {"projectId": project_id, "backtestId": backtest_id, "name": name}
        return (await self._post("backtests/chart/read", payload, ChartResponse)).chart

    async def read_orders(
        self, project_id: int, backtest_id: str, start: int, end: int
    ) -> OrdersResponse:
        payload = {"projectId": project_id, "backtestId": backtest_id, "start": start, "end": end}
        return await self._post("backtests/orders/read", payload, OrdersResponse)

    async def _post[R: Envelope](
        self, endpoint: str, payload: Mapping[str, object], response_type: type[R]
    ) -> R:
        try:
            response = await self._http.post(endpoint, json=payload)
            response.raise_for_status()
            body = response_type.model_validate_json(response.content)
        except (httpx.HTTPError, ValidationError) as error:
            raise VendorRequestError(f"QuantConnect {endpoint} failed: {error}") from error
        if not body.success:
            reason = "; ".join(body.errors) or "unknown error"
            raise VendorRequestError(f"QuantConnect {endpoint} failed: {reason}")
        return body
