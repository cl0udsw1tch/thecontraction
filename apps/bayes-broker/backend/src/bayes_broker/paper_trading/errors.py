from bayes_broker.errors import ConflictError, InvalidRequestError, NotFoundError


class PaperTradingSessionNotFoundError(NotFoundError):
    pass


class PaperTradingNotConfiguredError(InvalidRequestError):
    pass


class SessionNotRunningError(ConflictError):
    pass
