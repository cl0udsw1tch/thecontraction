import uuid
from collections.abc import Mapping
from typing import Final, override

from bayes_broker.auth.interface import Authenticator, AuthPlugin
from bayes_broker.users.models import UserId

_HEADER: Final = "x-user-id"


class DevHeaderAuthenticator(Authenticator):
    @override
    async def authenticate(self, headers: Mapping[str, str]) -> UserId | None:
        raw = headers.get(_HEADER)
        if raw is None:
            return None
        try:
            return UserId(uuid.UUID(raw))
        except ValueError:
            return None


PLUGIN = AuthPlugin(key="dev_header", name="Development header", factory=DevHeaderAuthenticator)
