from __future__ import annotations

import asyncio
import os
from typing import TYPE_CHECKING, override

import boto3
import botocore.session
from botocore.exceptions import ClientError
from duckdb import DuckDBPyConnection

from bayes_broker.storage.errors import StoredObjectNotFoundError
from bayes_broker.storage.interface import ObjectStore

from .settings import S3Settings

if TYPE_CHECKING:
    from mypy_boto3_s3 import S3Client


class S3Store(ObjectStore):
    def __init__(self, settings: S3Settings) -> None:
        self._settings = settings
        self._client: S3Client | None = None

    @override
    def location(self, key: str) -> str:
        return f"s3://{self._settings.bucket}/{key}"

    @override
    def configure(self, connection: DuckDBPyConnection) -> None:
        """Give DuckDB this project's credentials explicitly. Its credential chain is
        never used, because it would fall back to ~/.aws and possibly another account."""
        key_id = _literal(self._settings.access_key_id)
        secret = _literal(self._settings.secret_access_key.get_secret_value())
        region = _literal(self._settings.region)
        connection.execute("INSTALL httpfs; LOAD httpfs;")
        connection.execute(
            f"CREATE SECRET project_s3 (TYPE s3, KEY_ID {key_id}, SECRET {secret}, REGION {region})"
        )

    @override
    async def read(self, key: str) -> bytes:
        client = self._s3()

        def get() -> bytes:
            response = client.get_object(
                Bucket=self._settings.bucket,
                Key=key,
                ExpectedBucketOwner=self._settings.account_id,
            )
            return response["Body"].read()

        try:
            return await asyncio.to_thread(get)
        except ClientError as error:
            if error.response.get("Error", {}).get("Code") in {"NoSuchKey", "404"}:
                raise StoredObjectNotFoundError(f"No stored object {key!r}") from error
            raise

    @override
    async def write(self, key: str, data: bytes, content_type: str) -> None:
        client = self._s3()
        await asyncio.to_thread(
            lambda: client.put_object(
                Bucket=self._settings.bucket,
                Key=key,
                Body=data,
                ContentType=content_type,
                ExpectedBucketOwner=self._settings.account_id,
            )
        )

    def _s3(self) -> S3Client:
        if self._client is None:
            self._client = _isolated_client(self._settings)
        return self._client


def _isolated_client(settings: S3Settings) -> S3Client:
    """An S3 client that sees only this project's credentials. The AWS config and
    credentials files are blanked out so nothing in ~/.aws (which may belong to another
    account) can redirect or authenticate requests. ``ExpectedBucketOwner`` on every
    call refuses any bucket outside ``AWS__ACCOUNT_ID``."""
    core = botocore.session.Session()
    core.set_config_variable("config_file", os.devnull)
    core.set_config_variable("credentials_file", os.devnull)
    session = boto3.session.Session(
        botocore_session=core,
        aws_access_key_id=settings.access_key_id,
        aws_secret_access_key=settings.secret_access_key.get_secret_value(),
        region_name=settings.region,
    )
    return session.client("s3")


def _literal(value: str) -> str:
    # CREATE SECRET takes no bound parameters, so values are quoted as SQL literals.
    return "'" + value.replace("'", "''") + "'"
