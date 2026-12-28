from domain.errors import InvalidRequestError, NotFoundError


class StrategyNotFoundError(NotFoundError):
    """The strategy addressed by the URL doesn't exist (404)."""


class InvalidAnalysisRequestError(InvalidRequestError):
    pass
