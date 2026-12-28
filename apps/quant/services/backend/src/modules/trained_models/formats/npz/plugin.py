import io
import zipfile

import numpy as np

from modules.trained_models.formats.interface import ModelFormatPlugin


def _problem(content: bytes) -> str | None:
    try:
        with zipfile.ZipFile(io.BytesIO(content)) as archive:
            names = archive.namelist()
            if not names or not all(name.endswith(".npy") for name in names):
                return "isn't an .npz archive of arrays"
            for name in names:
                with archive.open(name) as member:
                    # Refuses object arrays, which would unpickle when loaded.
                    np.lib.format.read_array(member, allow_pickle=False)
    except (zipfile.BadZipFile, ValueError, OSError) as error:
        return f"isn't an .npz archive of plain arrays ({error})"
    return None


PLUGIN = ModelFormatPlugin(
    key="npz", name="numpy .npz", extension=".npz", runs_code=False, problem=_problem
)
