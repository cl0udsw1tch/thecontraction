from core.errors import ConflictError, NotFoundError


class TickerAlreadyTrackedError(ConflictError):
    pass


class TickerNotTrackedError(NotFoundError):
    pass
