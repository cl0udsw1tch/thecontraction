class VendorError(Exception):
    """Base for failures configuring or talking to an external vendor."""


class VendorConfigurationError(VendorError):
    """The vendor can't be used as configured, e.g. missing credentials."""


class VendorRequestError(VendorError):
    """The vendor rejected a request or returned something unusable."""


class UnknownVendorError(VendorError):
    """No installed vendor plugin has this key, or it doesn't offer the capability."""


class CoverageError(VendorError):
    """The request falls outside what the vendor's data covers."""


class VendorNotImplementedError(VendorError):
    """The vendor is known to the catalog but its adapter isn't built yet."""

    def __init__(self, vendor: str, capability: str) -> None:
        super().__init__(f"{vendor} {capability} is not implemented yet")
