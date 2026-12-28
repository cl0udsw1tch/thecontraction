from api.modules import auth
from domain.plugins import discover, select

from .interface import Authenticator, AuthPlugin


def create_authenticator(backend: str) -> Authenticator:
    """Build the auth plugin selected by ``AUTH_BACKEND``."""
    return select(discover(auth, AuthPlugin), backend, "auth").factory()
