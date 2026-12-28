from collections.abc import Mapping

from modules.trained_models import formats
from plugins import discover, select

from .interface import ModelFormatPlugin


def model_formats() -> Mapping[str, ModelFormatPlugin]:
    return discover(formats, ModelFormatPlugin)


def model_format(key: str) -> ModelFormatPlugin:
    """Raises ``PluginNotFoundError`` for an unknown key."""
    return select(model_formats(), key, "model format")
