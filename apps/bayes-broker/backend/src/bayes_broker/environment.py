"""Where configuration files live, independent of the working directory."""

from pathlib import Path
from typing import Final

# backend/, found from this file's place in the source tree (src/bayes_broker/).
# Settings load backend/.env by absolute path so the API, migrations and CLIs read
# the same configuration whichever directory they're started from.
BACKEND_ROOT: Final = Path(__file__).resolve().parents[2]
ENV_FILE: Final = BACKEND_ROOT / ".env"
# The repository root, which holds tracked content folders such as papers/ and subrepos/.
REPO_ROOT: Final = BACKEND_ROOT.parent
