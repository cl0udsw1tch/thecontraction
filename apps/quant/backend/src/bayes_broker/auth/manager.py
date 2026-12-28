from bayes_broker import auth
from bayes_broker.plugins import discover, select

from .interface import Authenticator, AuthPlugin


def create_authenticator(backend: str) -> Authenticator:
    """Build the auth plugin selected by ``AUTH_BACKEND``."""
    return select(discover(auth, AuthPlugin), backend, "auth").factory()
