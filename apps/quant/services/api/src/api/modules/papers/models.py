import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from enum import StrEnum
from typing import NewType, Self, TypedDict
from urllib.parse import urlsplit

PaperId = NewType("PaperId", uuid.UUID)

# Links we show but never keep as the archived copy: teaching copies on course pages
# aren't official releases, and a publisher's preview is only part of the work.
_NOT_ARCHIVED_KINDS = frozenset({"course_copy", "preview"})


class PaperKind(StrEnum):
    PAPER = "paper"  # An article: journal, working paper or preprint.
    BOOK = "book"


class SummaryBasis(StrEnum):
    PAPER = "paper"  # Checked against the paper's text.
    SECONDARY = "secondary"  # Written from the literature; the text wasn't available.


class PaperLinkJson(TypedDict):
    kind: str  # e.g. "arxiv", "author", "working_paper", "publisher", "course_copy".
    url: str
    note: str | None


@dataclass(frozen=True, slots=True)
class PaperLink:
    """Somewhere a paper can be read or looked up."""

    kind: str
    url: str
    note: str | None = None

    @classmethod
    def from_json(cls, data: PaperLinkJson) -> Self:
        return cls(data["kind"], data["url"], data["note"])

    def to_json(self) -> PaperLinkJson:
        return {"kind": self.kind, "url": self.url, "note": self.note}

    @property
    def pdf_url(self) -> str | None:
        """The PDF this link leads to, if any. An arXiv abstract page refuses to be
        framed, but its PDF doesn't."""
        parts = urlsplit(self.url)
        is_arxiv = self.kind == "arxiv" and parts.netloc.endswith("arxiv.org")
        if is_arxiv and parts.path.startswith("/abs/"):
            return f"https://arxiv.org/pdf/{parts.path.removeprefix('/abs/')}"
        if parts.path.lower().endswith(".pdf"):
            return self.url
        return None

    @property
    def archivable(self) -> bool:
        """Whether we may keep a copy: a PDF from an official source."""
        return self.pdf_url is not None and self.kind not in _NOT_ARCHIVED_KINDS


# Entities are plain dataclasses that know nothing about storage (see users.models).
@dataclass(eq=False, kw_only=True)
class PaperCategory:
    """A section of the library, e.g. "Volatility". Ordered by ``position``."""

    key: str  # kebab-case, e.g. "volatility".
    name: str
    description: str | None = None
    position: int = 0

    def revise(self, other: Self) -> None:
        self.name = other.name
        self.description = other.description
        self.position = other.position


@dataclass(eq=False, kw_only=True)
class Paper:
    """A paper or book in the team's library. Title and year identify it."""

    title: str
    authors: list[str]
    year: int
    kind: PaperKind = PaperKind.PAPER
    journal: str | None = None  # Papers.
    publisher: str | None = None  # Books.
    edition: str | None = None  # Books, e.g. "2nd".
    covers: str | None = None  # What we read it for.
    free: bool = False  # Freely available from an official source.
    start_here: bool = False  # Read first.
    fallback: str | None = None  # Where to look when no link has the paper.
    links: list[PaperLinkJson] = field(default_factory=list)  # In order of preference.
    category_key: str | None = None
    tags: list[str] = field(default_factory=list)  # kebab-case topics, e.g. "price-impact".
    summary: str | None = None  # Markdown with LaTeX math: the key results, explained.
    summary_basis: SummaryBasis | None = None
    archive_key: str | None = None  # Our copy's key in the object store, once archived.
    id: PaperId = field(default_factory=lambda: PaperId(uuid.uuid4()))
    added_at: datetime = field(default_factory=lambda: datetime.now(UTC))

    @property
    def sources(self) -> list[PaperLink]:
        return [PaperLink.from_json(link) for link in self.links]

    @property
    def archive_source(self) -> PaperLink | None:
        """The preferred link we may copy the PDF from."""
        return next((link for link in self.sources if link.archivable), None)

    def revise(self, other: Self) -> None:
        """Take everything from ``other`` but identity and the archived copy: the
        library being imported is the source of truth."""
        self.authors = list(other.authors)
        self.kind = other.kind
        self.journal = other.journal
        self.publisher = other.publisher
        self.edition = other.edition
        self.covers = other.covers
        self.free = other.free
        self.start_here = other.start_here
        self.fallback = other.fallback
        self.links = list(other.links)
        self.category_key = other.category_key
        self.tags = list(other.tags)
        self.summary = other.summary
        self.summary_basis = other.summary_basis
