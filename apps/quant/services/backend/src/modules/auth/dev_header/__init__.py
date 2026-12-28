"""Development-only auth plugin: trusts a caller-supplied ``X-User-Id`` header.

Not secure; replace with a real provider (e.g. Supabase Auth) before exposing the API.
"""

from .plugin import PLUGIN

__all__ = ["PLUGIN"]
