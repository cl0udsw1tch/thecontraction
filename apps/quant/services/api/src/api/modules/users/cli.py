"""Register a user from the command line, e.g. the first user (registering via
the API requires an existing user)."""

import argparse
import asyncio

from api.settings import Settings
from api.tables import load_tables
from core.errors import AppError
from persistence.db.interface import scope
from persistence.db.manager import create_database

from . import postgres
from .service import UserService


async def _register(email: str, display_name: str) -> None:
    load_tables()
    database = create_database(Settings().database_backend)
    try:
        user = await UserService(scope(database, postgres.repository)).register(email, display_name)
    finally:
        await database.dispose()
    print(f"Registered {user.email} with id {user.id}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Register a Bayes Broker user.")
    parser.add_argument("email")
    parser.add_argument("display_name")
    args = parser.parse_args()
    try:
        asyncio.run(_register(args.email, args.display_name))
    except AppError as error:
        parser.exit(1, f"{error}\n")
