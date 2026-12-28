from domain.errors import AppError, ConflictError, InvalidRequestError, NotFoundError


class ModelNotFoundError(NotFoundError):
    pass


class ModelVersionConflictError(ConflictError):
    """Another registration took this version of the key first."""


class ModelFileMismatchError(ConflictError):
    """The stored file no longer matches the SHA-256 recorded when it was registered."""


class InvalidModelError(InvalidRequestError):
    """A registration was refused: an unknown or unsafe format, a file that isn't in its
    format, or a trained model without its provenance."""


class ModelSourceError(AppError):
    """The commit a model was trained at couldn't be found."""
