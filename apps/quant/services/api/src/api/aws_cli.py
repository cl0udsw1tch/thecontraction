"""``bayes-broker-aws``: the AWS CLI against the project's account, with services/api/.env."""

import api.environment  # noqa: F401  (loads services/api/.env: AWS__*)
from persistence.storage.s3.cli import main

__all__ = ["main"]
