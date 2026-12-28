"""Register and list trained model files.

Usage: ``bayes-broker-models {formats,list,register}``. ``register FILE`` stores a
model's file as the next version of its key, with its metadata. A model we trained
(``--origin trained``) records the script that trained it (``--source-path``) and the
commit it ran at: by default this repository's head. A model trained in another
repository (``--source-repo``) needs ``--source-commit``. Pickle and joblib files are
accepted only from models we trained.
"""

import argparse
import asyncio
import json
from pathlib import Path

from pydantic import ValidationError

from api.environment import APP_ROOT
from api.settings import Settings
from api.tables import load_tables
from core.errors import AppError
from persistence.db.interface import scope
from persistence.db.manager import create_database
from persistence.storage.manager import create_store
from trained_models import git, postgres
from trained_models.errors import InvalidModelError
from trained_models.formats.manager import model_formats
from trained_models.models import ModelOrigin, ModelSpec, TrainedModel
from trained_models.service import TrainedModelService

from .schemas import ModelRegistration


def _print(model: TrainedModel) -> None:
    print(f"v{model.version:<3} {model.format:<13} {model.origin:<8} {model.key}  {model.id}")


async def _run(args: argparse.Namespace, spec: ModelSpec | None) -> None:
    settings = Settings()
    load_tables()
    database = create_database(settings.database_backend)
    try:
        service = TrainedModelService(
            scope(database, postgres.repository), create_store(settings.storage_backend)
        )
        if spec is None:
            for model in await service.all(args.key):
                _print(model)
            return
        model = await service.register(spec, args.file.expanduser().read_bytes())
        print("registered")
        _print(model)
    finally:
        await database.dispose()


def _source_commit(source_repo: str | None) -> str:
    """The commit a model was trained at, when not given: this repository's head."""
    if source_repo is not None:
        raise InvalidModelError("a model from another repository needs --source-commit")
    return git.head(APP_ROOT)


def _registration(args: argparse.Namespace) -> ModelSpec:
    commit = args.source_commit
    if commit is None and args.origin == ModelOrigin.TRAINED:
        commit = _source_commit(args.source_repo)
    return ModelRegistration(
        key=args.key,
        name=args.name,
        format=args.format,
        origin=args.origin,
        description=args.description,
        source_repo=args.source_repo,
        source_commit=commit,
        source_path=args.source_path,
        trained_at=args.trained_at,
        parameters=json.loads(args.parameters),
        metrics=json.loads(args.metrics),
    ).to_spec()


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage Bayes Broker's trained models.")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("formats", help="the formats a model's file may be stored as")
    listing = commands.add_parser("list", help="registered models, newest version first")
    listing.add_argument("--key")
    register = commands.add_parser("register", help="store a model's file and metadata")
    register.add_argument("file", type=Path)
    register.add_argument("--key", required=True, help="kebab-case; versions share a key")
    register.add_argument("--name", required=True)
    register.add_argument("--format", required=True, help="a key from `formats`")
    register.add_argument("--origin", required=True, choices=[o.value for o in ModelOrigin])
    register.add_argument("--description")
    register.add_argument(
        "--source-repo",
        help="key of the outside repository it was trained in; needs --source-commit",
    )
    register.add_argument("--source-commit", help="default: this repository's current head")
    register.add_argument("--source-path", help="the script or notebook that trained it")
    register.add_argument("--trained-at", help="ISO 8601 with a UTC offset")
    register.add_argument("--parameters", default="{}", help="hyperparameters, a JSON object")
    register.add_argument("--metrics", default="{}", help="evaluation results, a JSON object")
    args = parser.parse_args()

    if args.command == "formats":
        for plugin in model_formats().values():
            runs = "runs code" if plugin.runs_code else ""
            print(f"{plugin.key:<14} {plugin.extension:<8} {runs:<9}  {plugin.name}")
        return
    try:
        spec = _registration(args) if args.command == "register" else None
        if spec is not None and not args.file.expanduser().is_file():
            parser.error(f"no file at {args.file}")
        asyncio.run(_run(args, spec))
    except (ValidationError, json.JSONDecodeError) as error:
        parser.error(str(error))
    except AppError as error:
        parser.exit(1, f"{error}\n")
