"""Run the AWS CLI against this project's account only.

Usage: ``quant-aws <aws cli arguments>``, e.g. ``quant-aws s3 ls``.

Credentials come from ``AWS__*`` variables (the service loads them from its .env).
The CLI is pointed away from ~/.aws and any exported ``AWS_*`` variables, and every
invocation first checks the caller's account, refusing to run unless it matches
``AWS__ACCOUNT_ID``.
"""

import os
import subprocess
import sys

from domain.errors import ConfigurationError

from .settings import S3Settings, load_settings


def isolated_environment(settings: S3Settings) -> dict[str, str]:
    environment = {k: v for k, v in os.environ.items() if not k.startswith("AWS_")}
    environment.update(
        {
            "AWS_ACCESS_KEY_ID": settings.access_key_id,
            "AWS_SECRET_ACCESS_KEY": settings.secret_access_key.get_secret_value(),
            "AWS_REGION": settings.region,
            # Without these the CLI also reads ~/.aws, which may hold another account.
            "AWS_CONFIG_FILE": os.devnull,
            "AWS_SHARED_CREDENTIALS_FILE": os.devnull,
        }
    )
    return environment


def caller_account(environment: dict[str, str]) -> str:
    identity = subprocess.run(
        ["aws", "sts", "get-caller-identity", "--query", "Account", "--output", "text"],
        env=environment,
        capture_output=True,
        text=True,
        check=False,
    )
    if identity.returncode != 0:
        raise SystemExit(f"AWS identity check failed: {identity.stderr.strip()}")
    return identity.stdout.strip()


def main() -> None:
    try:
        settings = load_settings()
    except ConfigurationError as error:
        raise SystemExit(str(error)) from None
    environment = isolated_environment(settings)
    account = caller_account(environment)
    if account != settings.account_id:
        raise SystemExit(
            f"Refusing to run: these credentials belong to account {account}, "
            f"not the project's account {settings.account_id}"
        )
    completed = subprocess.run(["aws", *sys.argv[1:]], env=environment, check=False)
    raise SystemExit(completed.returncode)
