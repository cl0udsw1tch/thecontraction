"""Postgres tables and repository for papers."""

from collections.abc import Sequence
from typing import Final, override

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
    func,
    select,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from api.modules.papers.errors import PaperAlreadyExistsError
from api.modules.papers.models import Paper, PaperCategory, PaperId, PaperKind, SummaryBasis
from api.modules.papers.repository import PaperRepository
from persistence.db.interface import Transaction
from persistence.db.postgres.schema import enum_column, mapper_registry, metadata
from persistence.db.postgres.transaction import session_of

paper_categories: Final = Table(
    "paper_categories",
    metadata,
    Column("key", String(64), primary_key=True),
    Column("name", Text, nullable=False),
    Column("description", Text),
    Column("position", SmallInteger, nullable=False),
)

# Links are an ordered list always read and written whole, so JSONB. Tags are a text
# array with a GIN index, so filtering by tag is an indexed containment query.
papers: Final = Table(
    "papers",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("title", Text, nullable=False),
    Column("authors", ARRAY(Text), nullable=False),
    Column("year", SmallInteger, nullable=False),
    Column("kind", enum_column(PaperKind, "paper_kind"), nullable=False, server_default="paper"),
    Column("journal", Text),
    Column("publisher", Text),
    Column("edition", Text),
    Column("covers", Text),
    Column("free", Boolean, nullable=False),
    Column("start_here", Boolean, nullable=False),
    Column("fallback", Text),
    Column("links", JSONB, nullable=False),
    Column("category_key", String(64), ForeignKey("paper_categories.key", ondelete="SET NULL")),
    Column("tags", ARRAY(Text), nullable=False, server_default="{}"),
    Column("summary", Text),
    Column("summary_basis", enum_column(SummaryBasis, "summary_basis")),
    Column("archive_key", String(255)),
    Column("added_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    UniqueConstraint("title", "year"),
    Index("ix_papers_tags", "tags", postgresql_using="gin"),
)

mapper_registry.map_imperatively(PaperCategory, paper_categories)
mapper_registry.map_imperatively(Paper, papers)


class PostgresPaperRepository(PaperRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def all(self, tag: str | None = None, kind: PaperKind | None = None) -> Sequence[Paper]:
        statement = select(Paper).order_by(
            papers.c.start_here.desc(), papers.c.year, papers.c.title
        )
        if tag is not None:
            # Array containment, served by the GIN index on tags.
            statement = statement.where(papers.c.tags.contains([tag]))
        if kind is not None:
            statement = statement.where(papers.c.kind == kind)
        return (await self._session.scalars(statement)).all()

    @override
    async def get(self, paper_id: PaperId) -> Paper | None:
        return await self._session.get(Paper, paper_id)

    @override
    async def find(self, title: str, year: int) -> Paper | None:
        statement = select(Paper).where(papers.c.title == title, papers.c.year == year)
        return (await self._session.scalars(statement)).first()

    @override
    async def add(self, paper: Paper) -> Paper:
        self._session.add(paper)
        try:
            await self._session.flush()
        except IntegrityError as error:
            # The unique (title, year) constraint is the race-free duplicate check.
            raise PaperAlreadyExistsError(
                f"{paper.title!r} ({paper.year}) is already in the library"
            ) from error
        return paper

    @override
    async def categories(self) -> Sequence[PaperCategory]:
        statement = select(PaperCategory).order_by(
            paper_categories.c.position, paper_categories.c.name
        )
        return (await self._session.scalars(statement)).all()

    @override
    async def get_category(self, key: str) -> PaperCategory | None:
        return await self._session.get(PaperCategory, key)

    @override
    async def add_category(self, category: PaperCategory) -> PaperCategory:
        self._session.add(category)
        await self._session.flush()
        return category


def repository(transaction: Transaction) -> PaperRepository:
    return PostgresPaperRepository(session_of(transaction))
