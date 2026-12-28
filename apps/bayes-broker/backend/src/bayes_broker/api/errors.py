from collections.abc import Awaitable, Callable

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from bayes_broker.errors import ConflictError, InvalidRequestError, NotFoundError
from bayes_broker.vendors.errors import (
    CoverageError,
    UnknownVendorError,
    VendorConfigurationError,
    VendorNotImplementedError,
    VendorRequestError,
)

type ExceptionHandler = Callable[[Request, Exception], Awaitable[JSONResponse]]

_STATUS_BY_ERROR: dict[type[Exception], int] = {
    NotFoundError: status.HTTP_404_NOT_FOUND,
    ConflictError: status.HTTP_409_CONFLICT,
    InvalidRequestError: status.HTTP_422_UNPROCESSABLE_CONTENT,
    CoverageError: status.HTTP_422_UNPROCESSABLE_CONTENT,
    UnknownVendorError: status.HTTP_422_UNPROCESSABLE_CONTENT,
    VendorConfigurationError: status.HTTP_503_SERVICE_UNAVAILABLE,
    VendorNotImplementedError: status.HTTP_501_NOT_IMPLEMENTED,
    VendorRequestError: status.HTTP_502_BAD_GATEWAY,
}


def register_exception_handlers(app: FastAPI) -> None:
    for error_type, status_code in _STATUS_BY_ERROR.items():
        app.add_exception_handler(error_type, _respond_with(status_code))


def _respond_with(status_code: int) -> ExceptionHandler:
    async def respond(request: Request, error: Exception) -> JSONResponse:
        return JSONResponse({"detail": str(error)}, status_code=status_code)

    return respond
