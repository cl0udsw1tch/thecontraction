"""The API's configuration: its ``.env`` file, loaded into the process environment.

Importing this module (``settings`` does) loads ``services/api/.env`` by absolute path,
so the API, migrations and CLIs read the same configuration whichever directory they're
started from. Shared packages read plain environment variables, so they never need to
know where the file is; variables already set take precedence over the file.
"""

import os
from pathlib import Path
from typing import Final

from dotenv import load_dotenv

# services/api/, found from this file's place in the source tree (src/api/).
SERVICE_ROOT: Final = Path(__file__).resolve().parents[2]
ENV_FILE: Final = SERVICE_ROOT / ".env"
# The app's root (apps/quant/), which holds tracked content folders such as papers/.
APP_ROOT: Final = SERVICE_ROOT.parents[1]

load_dotenv(ENV_FILE, override=False)
# Local object storage defaults to the API's own data folder, not the working directory.
os.environ.setdefault("LOCAL_STORAGE__ROOT", str(SERVICE_ROOT / "data" / "market"))
