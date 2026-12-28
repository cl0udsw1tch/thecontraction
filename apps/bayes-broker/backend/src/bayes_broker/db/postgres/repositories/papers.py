from collections.abc import Sequence
from typing import override

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.db.postgres.tables import paper_categories, papers
from bayes_broker.papers.errors import PaperAlreadyExistsError
from bayes_broker.papers.models import Paper, PaperCategory, PaperId, PaperKind
from bayes_broker.papers.repository import PaperRepository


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
