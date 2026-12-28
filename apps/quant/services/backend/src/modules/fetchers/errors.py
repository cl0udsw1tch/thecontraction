from errors import AppError


class FetchError(AppError):
    """A document couldn't be downloaded."""
