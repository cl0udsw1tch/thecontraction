from domain.errors import ConflictError, NotFoundError


class DeploymentNotFoundError(NotFoundError):
    pass


class DeploymentFinishedError(ConflictError):
    """The deployment already finished, so it can't be stopped."""
