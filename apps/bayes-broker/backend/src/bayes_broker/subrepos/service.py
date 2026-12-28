import re
from dataclasses import replace
from pathlib import Path
from urllib.parse import urlsplit

from . import git
from .errors import SubRepoAlreadyExistsError, SubRepoGitError, SubRepoNotFoundError
from .manifest import load_manifest, save_manifest
from .models import CloneState, CloneStatus, SubRepo


class SubRepoService:
    """Outside repositories, kept as local clones under ``root`` and pinned by its
    manifest. Synchronous: only the CLI uses it, and git is a subprocess."""

    def __init__(self, root: Path) -> None:
        self._root = root

    def repos(self) -> list[SubRepo]:
        return load_manifest(self._root)

    def get(self, key: str) -> SubRepo:
        repo = next((repo for repo in self.repos() if repo.key == key), None)
        if repo is None:
            raise SubRepoNotFoundError(f"No repo {key!r} in the manifest")
        return repo

    def path(self, key: str) -> Path:
        return self._root / key

    def status(self) -> list[CloneStatus]:
        return [self._status(repo) for repo in self.repos()]

    def sync(self) -> list[CloneStatus]:
        """Clone what's missing and move every clean clone to its pinned commit. A
        clone with local changes is left as it is."""
        statuses = []
        for repo in self.repos():
            path = self.path(repo.key)
            if not path.exists():
                git.clone(repo.url, path)
            if not git.is_dirty(path):
                git.checkout(path, repo.commit)
            statuses.append(self._status(repo))
        return statuses

    def add(
        self,
        url: str,
        key: str | None = None,
        description: str | None = None,
        license: str | None = None,
    ) -> SubRepo:
        """Add a repository pinned to its current head, cloning it unless a clone of
        the same URL is already in place."""
        repos = self.repos()
        key = key or _key_from_url(url)
        if any(repo.key == key for repo in repos):
            raise SubRepoAlreadyExistsError(f"{key!r} is already in the manifest")
        path = self.path(key)
        if not path.exists():
            git.clone(url, path)
        elif git.origin(path) != url:
            raise SubRepoGitError(f"{path} is a clone of {git.origin(path)}, not {url}")
        repo = SubRepo(
            key=key, url=url, commit=git.head(path), description=description, license=license
        )
        save_manifest(self._root, [*repos, repo])
        return repo

    def pin(self, key: str) -> SubRepo:
        """Pin a repository to the commit its clone is at now."""
        repo = self.get(key)
        path = self.path(key)
        if git.is_dirty(path):
            raise SubRepoGitError(f"{path} has local changes; commit or discard them first")
        pinned = replace(repo, commit=git.head(path))
        save_manifest(self._root, [pinned if r.key == key else r for r in self.repos()])
        return pinned

    def _status(self, repo: SubRepo) -> CloneStatus:
        path = self.path(repo.key)
        if not path.exists():
            return CloneStatus(repo, CloneState.MISSING, None)
        commit = git.head(path)
        if git.is_dirty(path):
            return CloneStatus(repo, CloneState.DIRTY, commit)
        state = CloneState.PINNED if commit == repo.commit else CloneState.MOVED
        return CloneStatus(repo, state, commit)


def _key_from_url(url: str) -> str:
    """The default key for a URL: ``https://github.com/o/Some_Repo.git`` gives ``some-repo``."""
    name = urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1].removesuffix(".git")
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
