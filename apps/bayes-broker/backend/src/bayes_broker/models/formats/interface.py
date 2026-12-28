"""The model-format contract: what a trained model's file may be stored as.

A format plugin is a subpackage of ``models.formats`` exposing
``PLUGIN: ModelFormatPlugin``. Each recognises its files by their bytes, so a file
registered under the wrong format is refused before it's stored. Adding a format means
adding a package.
"""

from collections.abc import Callable
from dataclasses import dataclass

from bayes_broker.plugins import Plugin


@dataclass(frozen=True, slots=True, kw_only=True)
class ModelFormatPlugin(Plugin):
    extension: str  # With the dot, e.g. ".onnx".
    # Loading a file of this format can run arbitrary code (pickle and its wrappers), so
    # only models we trained ourselves may use it.
    runs_code: bool
    problem: Callable[[bytes], str | None]  # Why the bytes aren't this format, or None.
