from core.errors import ConflictError, NotFoundError


class UserNotFoundError(NotFoundError):
    pass


class EmailAlreadyRegisteredError(ConflictError):
    pass
