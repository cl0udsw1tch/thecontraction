from bayes_broker.errors import AppError, ConflictError, InvalidRequestError, NotFoundError


class SubRepoNotFoundError(NotFoundError):
    pass


class SubRepoAlreadyExistsError(ConflictError):
    pass


class InvalidManifestError(InvalidRequestError):
    """The manifest couldn't be read."""


class SubRepoGitError(AppError):
    """A git command failed."""
