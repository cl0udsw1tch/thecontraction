from bayes_broker.errors import AppError


class FetchError(AppError):
    """A document couldn't be downloaded."""
