"""Expected, client-facing failures. The API layer maps each family to an HTTP status."""


class AppError(Exception):
    pass


class NotFoundError(AppError):
    pass


class ConflictError(AppError):
    pass


class InvalidRequestError(AppError):
    pass


class ConfigurationError(Exception):
    """A component or plugin is misconfigured (missing settings, unknown plugin key).
    Raised at startup or when a plugin is first built; not a client error."""


class VendorError(Exception):
    """Base for failures configuring or talking to an external vendor (a data source,
    backtester or broker)."""


class VendorConfigurationError(VendorError):
    """The vendor can't be used as configured, e.g. missing credentials."""


class VendorRequestError(VendorError):
    """The vendor rejected a request or returned something unusable."""


class UnknownVendorError(VendorError):
    """No installed plugin has this key, or it doesn't offer what was asked."""


class CoverageError(VendorError):
    """The request falls outside what the vendor's data covers."""


class VendorNotImplementedError(VendorError):
    """The vendor is listed as planned but its adapter isn't built yet."""

    def __init__(self, vendor: str, capability: str) -> None:
        super().__init__(f"{vendor} {capability} is not implemented yet")
