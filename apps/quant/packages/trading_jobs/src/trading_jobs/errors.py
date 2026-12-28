from errors import ConflictError, NotFoundError


class TradingJobNotFoundError(NotFoundError):
    pass


class TradingJobFinishedError(ConflictError):
    """The trading job already finished, so it can't be stopped."""
