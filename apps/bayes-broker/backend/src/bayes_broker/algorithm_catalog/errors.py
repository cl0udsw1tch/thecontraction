from bayes_broker.errors import InvalidRequestError, NotFoundError


class UnknownAlgorithmError(InvalidRequestError):
    """A request body names an algorithm that doesn't exist (422)."""


class AlgorithmNotFoundError(NotFoundError):
    """The algorithm addressed by the URL doesn't exist (404)."""


class InvalidParametersError(InvalidRequestError):
    pass
