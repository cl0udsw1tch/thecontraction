"""The backtest worker's configuration: its ``.env`` file, loaded into the environment.

Importing this module (``settings`` does) loads ``services/backtest_worker/.env`` by absolute
path; variables already set take precedence, so a deployment can configure the worker
with environment variables alone.
"""

import os
from pathlib import Path
from typing import Final

from dotenv import load_dotenv

# services/backtest_worker/, found from this file's place in the source tree (src/backtest_worker/).
SERVICE_ROOT: Final = Path(__file__).resolve().parents[2]
ENV_FILE: Final = SERVICE_ROOT / ".env"

load_dotenv(ENV_FILE, override=False)
# Local object storage defaults to the API's data folder: both services read the same files.
os.environ.setdefault("LOCAL_STORAGE__ROOT", str(SERVICE_ROOT.parent / "api" / "data" / "market"))
