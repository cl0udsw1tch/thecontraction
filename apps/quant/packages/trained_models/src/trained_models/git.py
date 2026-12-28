"""The one git command model registration needs: the commit the repository is at."""

import subprocess
from pathlib import Path

from .errors import ModelSourceError


def head(path: Path) -> str:
    try:
        result = subprocess.run(
            ["git", "rev-parse", "HEAD"], cwd=path, capture_output=True, text=True, check=False
        )
    except FileNotFoundError as error:
        raise ModelSourceError("git isn't installed") from error
    if result.returncode != 0:
        raise ModelSourceError(f"git rev-parse failed: {result.stderr.strip()}")
    return result.stdout.strip()
