"""The tracked manifest of outside repositories: ``subrepos/manifest.json``.

The manifest is the source of truth; the clones beside it are git-excluded and rebuilt
from it by ``bayes-broker-repos sync``.
"""

from collections.abc import Sequence
from pathlib import Path
from typing import Final

from pydantic import ValidationError

from bayes_broker.environment import REPO_ROOT

from .errors import InvalidManifestError
from .models import SubRepo
from .schemas import Manifest, SubRepoEntry

SUBREPOS_ROOT: Final = REPO_ROOT / "subrepos"
MANIFEST_NAME: Final = "manifest.json"


def load_manifest(root: Path) -> list[SubRepo]:
    """The repositories in ``root``'s manifest; none if it has no manifest yet."""
    path = root / MANIFEST_NAME
    if not path.is_file():
        return []
    try:
        manifest = Manifest.model_validate_json(path.read_text())
    except ValidationError as error:
        raise InvalidManifestError(f"{path}: {error}") from error
    return [entry.to_repo() for entry in manifest.repos]


def save_manifest(root: Path, repos: Sequence[SubRepo]) -> None:
    """Write the manifest, sorted by key so diffs stay small."""
    entries = [SubRepoEntry.of(repo) for repo in sorted(repos, key=lambda repo: repo.key)]
    text = Manifest(repos=entries).model_dump_json(indent=2)
    root.mkdir(parents=True, exist_ok=True)
    (root / MANIFEST_NAME).write_text(f"{text}\n")
