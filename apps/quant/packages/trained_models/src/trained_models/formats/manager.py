from collections.abc import Mapping

from plugin_framework import discover, select
from trained_models import formats

from .interface import ModelFormatPlugin


def model_formats() -> Mapping[str, ModelFormatPlugin]:
    return discover(formats, ModelFormatPlugin)


def model_format(key: str) -> ModelFormatPlugin:
    """Raises ``PluginNotFoundError`` for an unknown key."""
    return select(model_formats(), key, "model format")
