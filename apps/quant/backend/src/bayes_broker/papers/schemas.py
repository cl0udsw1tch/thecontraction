from datetime import datetime
from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from bayes_broker.schema_types import Slug

from .models import Paper, PaperCategory, PaperId, PaperKind, PaperLink, SummaryBasis


class PaperCategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    key: str
    name: str
    description: str | None
    position: int


class PaperLinkRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    kind: str
    url: str
    note: str | None
    pdf_url: str | None  # A PDF this link leads to, which can be shown in a frame.


class PaperRead(BaseModel):
    id: PaperId
    title: str
    authors: list[str]
    year: int
    kind: PaperKind
    journal: str | None
    publisher: str | None
    edition: str | None
    covers: str | None
    free: bool
    start_here: bool
    fallback: str | None
    links: list[PaperLinkRead]
    category: str | None  # A PaperCategoryRead key.
    tags: list[str]
    summary: str | None  # Markdown with $inline$ and $$display$$ LaTeX math.
    summary_basis: SummaryBasis | None
    archived: bool  # GET /papers/{id}/pdf serves our copy.
    added_at: datetime

    @classmethod
    def of(cls, paper: Paper) -> Self:
        return cls(
            id=paper.id,
            title=paper.title,
            authors=paper.authors,
            year=paper.year,
            kind=paper.kind,
            journal=paper.journal,
            publisher=paper.publisher,
            edition=paper.edition,
            covers=paper.covers,
            free=paper.free,
            start_here=paper.start_here,
            fallback=paper.fallback,
            links=[PaperLinkRead.model_validate(link) for link in paper.sources],
            category=paper.category_key,
            tags=paper.tags,
            summary=paper.summary,
            summary_basis=paper.summary_basis,
            archived=paper.archive_key is not None,
            added_at=paper.added_at,
        )


# The library format (see papers/library.py): a JSON object with "categories" and "papers".


class PaperCategoryImport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    key: Slug
    name: str = Field(min_length=1)
    description: str | None = None

    def to_category(self, position: int) -> PaperCategory:
        return PaperCategory(
            key=self.key, name=self.name, description=self.description, position=position
        )


class PaperLinkImport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    kind: str = Field(pattern=r"^[a-z][a-z_]*$")
    url: str = Field(pattern=r"^https?://\S+$")
    note: str | None = None


class PaperImport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: str = Field(min_length=1)
    authors: list[str] = Field(min_length=1)
    year: int = Field(ge=1600, le=2200)
    kind: PaperKind = PaperKind.PAPER
    journal: str | None = None
    publisher: str | None = None
    edition: str | None = None
    covers: str | None = None
    free: bool = False
    start_here: bool = False
    links: list[PaperLinkImport] = Field(default_factory=list)
    fallback: str | None = None
    category: Slug | None = None
    tags: list[Slug] = Field(default_factory=list)

    def to_paper(
        self, summary: str | None = None, summary_basis: SummaryBasis | None = None
    ) -> Paper:
        return Paper(
            title=self.title.strip(),
            authors=[author.strip() for author in self.authors],
            year=self.year,
            kind=self.kind,
            journal=self.journal,
            publisher=self.publisher,
            edition=self.edition,
            covers=self.covers,
            free=self.free,
            start_here=self.start_here,
            fallback=self.fallback,
            links=[PaperLink(link.kind, link.url, link.note).to_json() for link in self.links],
            category_key=self.category,
            tags=list(dict.fromkeys(self.tags)),
            summary=summary,
            summary_basis=summary_basis,
        )


class LibraryImport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    note: str | None = None  # About the list as a whole; not stored.
    categories: list[PaperCategoryImport] = Field(default_factory=list)  # In display order.
    papers: list[PaperImport]

    @model_validator(mode="after")
    def _consistent(self) -> Self:
        keys = [category.key for category in self.categories]
        if len(keys) != len(set(keys)):
            raise ValueError("category keys must be unique")
        unknown = {p.category for p in self.papers if p.category and p.category not in keys}
        if unknown:
            raise ValueError(f"papers name undefined categories: {sorted(unknown)}")
        identities = [(p.title.strip(), p.year) for p in self.papers]
        if len(identities) != len(set(identities)):
            raise ValueError("a title and year appears more than once")
        return self
