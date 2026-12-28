from dataclasses import dataclass
from enum import StrEnum


@dataclass(frozen=True, slots=True, kw_only=True)
class SubRepo:
    """An outside repository we keep a local clone of, pinned to one commit."""

    key: str  # kebab-case; also the clone's folder name.
    url: str
    commit: str  # The full hash the clone should be checked out at.
    description: str | None = None
    license: str | None = None  # An SPDX id, or None when the repository declares none.


class CloneState(StrEnum):
    MISSING = "missing"  # Not cloned yet.
    PINNED = "pinned"  # At the pinned commit, with no local changes.
    MOVED = "moved"  # At another commit.
    DIRTY = "dirty"  # Has local changes, so sync leaves it alone.


@dataclass(frozen=True, slots=True)
class CloneStatus:
    repo: SubRepo
    state: CloneState
    head: str | None  # The commit checked out, if cloned.
