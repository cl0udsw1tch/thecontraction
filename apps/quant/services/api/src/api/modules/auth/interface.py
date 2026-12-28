"""The authentication contract: who is calling.

An auth plugin is a subpackage of ``auth`` exposing ``PLUGIN: AuthPlugin``. Routes
never see the mechanism; they depend on the current user resolved through the
configured authenticator (``users.dependencies.get_current_user``).
"""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Protocol

from api.modules.users.models import UserId
from plugin_framework import Plugin


class Authenticator(Protocol):
    async def authenticate(self, headers: Mapping[str, str]) -> UserId | None:
        """The caller's user id, or ``None`` when the request carries no valid identity."""
        ...


type AuthenticatorFactory = Callable[[], Authenticator]


@dataclass(frozen=True, slots=True, kw_only=True)
class AuthPlugin(Plugin):
    factory: AuthenticatorFactory
