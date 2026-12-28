from core.errors import ConflictError, InvalidRequestError, NotFoundError


class DeploymentNotFoundError(NotFoundError):
    pass


class BrokerNotConfiguredError(InvalidRequestError):
    pass


class DeploymentNotRunningError(ConflictError):
    pass
