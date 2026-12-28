"""The git commands the clones need. The only place that runs ``git``.

Arguments that come from outside (URLs, paths) follow ``--`` so they can't be read as
options; commits are validated hashes. Nothing here runs code from a cloned repository:
clones don't recurse into submodules, and repository hooks are never installed by clone.
"""

import subprocess
from pathlib import Path

from .errors import SubRepoGitError


def _git(*args: str, cwd: Path | None = None) -> str:
    try:
        result = subprocess.run(
            ["git", *args], cwd=cwd, capture_output=True, text=True, check=False
        )
    except FileNotFoundError as error:
        raise SubRepoGitError("git isn't installed") from error
    if result.returncode != 0:
        raise SubRepoGitError(f"git {args[0]} failed: {result.stderr.strip()}")
    return result.stdout.strip()


def clone(url: str, path: Path) -> None:
    _git("clone", "--quiet", "--", url, str(path))


def head(path: Path) -> str:
    return _git("rev-parse", "HEAD", cwd=path)


def origin(path: Path) -> str:
    return _git("remote", "get-url", "origin", cwd=path)


def is_dirty(path: Path) -> bool:
    return bool(_git("status", "--porcelain", cwd=path))


def checkout(path: Path, commit: str) -> None:
    """Check out ``commit`` (detached), fetching first if the clone doesn't have it."""
    try:
        _git("cat-file", "-e", f"{commit}^{{commit}}", cwd=path)
    except SubRepoGitError:
        _git("fetch", "--quiet", "origin", cwd=path)
    _git("checkout", "--quiet", "--detach", commit, cwd=path)
