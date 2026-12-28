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
