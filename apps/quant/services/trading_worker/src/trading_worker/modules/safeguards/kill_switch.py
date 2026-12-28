"""The kill switch: a file whose existence halts every live trading job on this worker.

Create it to stop trading at once (the worker closes what it can, then fails its live
jobs with the reason); delete it before starting live jobs again. A file, so it works
when the API, the database and the rest are down; the worker looks at it on every update
from the data stream and at least every checkpoint.
"""

import contextlib
from pathlib import Path


class KillSwitch:
    def __init__(self, path: Path) -> None:
        self._path = path

    @property
    def path(self) -> Path:
        return self._path

    def reason(self) -> str | None:
        """Why trading must stop, if the switch is thrown. The file's first line, if it
        has one, says why."""
        if not self._path.exists():
            return None
        note = ""
        with contextlib.suppress(OSError, IndexError):
            note = self._path.read_text().strip().splitlines()[0]
        return f"kill switch engaged ({self._path})" + (f": {note}" if note else "")
