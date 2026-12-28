from core.plugins import discover, select
from modules import auth

from .interface import Authenticator, AuthPlugin


def create_authenticator(backend: str) -> Authenticator:
    """Build the auth plugin selected by ``AUTH_BACKEND``."""
    return select(discover(auth, AuthPlugin), backend, "auth").factory()
