"""Where configuration files live, independent of the working directory."""

from pathlib import Path
from typing import Final

# services/backend/, found from this file's place in the source tree (src/).
# Settings load backend/.env by absolute path so the API, migrations and CLIs read
# the same configuration whichever directory they're started from.
BACKEND_ROOT: Final = Path(__file__).resolve().parents[1]
ENV_FILE: Final = BACKEND_ROOT / ".env"
# The app's root (apps/quant/), which holds tracked content folders such as papers/.
APP_ROOT: Final = BACKEND_ROOT.parents[1]
