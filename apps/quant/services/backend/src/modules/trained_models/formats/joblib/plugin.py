from typing import Final

from modules.trained_models.formats.interface import ModelFormatPlugin
from modules.trained_models.formats.signatures import opens_pickle

# joblib.dump compresses with these when asked: zlib, gzip, bz2, xz, lzma, lz4, and
# the "ZF" container of joblib before 0.10.
_COMPRESSED: Final = (
    b"\x78",
    b"\x1f\x8b",
    b"BZh",
    b"\xfd7zXZ\x00",
    b"]\x00\x00",
    b'\x04"M\x18',
    b"ZF",
)


def _problem(content: bytes) -> str | None:
    # An uncompressed dump is a pickle with array buffers after it, so it needn't end
    # with the pickle STOP opcode.
    if opens_pickle(content) or content.startswith(_COMPRESSED):
        return None
    return "isn't a joblib dump"


PLUGIN = ModelFormatPlugin(
    key="joblib", name="joblib", extension=".joblib", runs_code=True, problem=_problem
)
