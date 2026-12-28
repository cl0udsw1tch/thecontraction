from collections.abc import Sequence
from dataclasses import dataclass
from typing import Final

from bayes_broker.db.interface import UnitOfWorkFactory
from bayes_broker.fetchers.errors import FetchError
from bayes_broker.fetchers.interface import DocumentFetcher
from bayes_broker.storage.interface import ObjectStore

from .errors import (
    InvalidPaperCopyError,
    PaperFetchError,
    PaperNotArchivedError,
    PaperNotFoundError,
)
from .models import Paper, PaperCategory, PaperId, PaperKind

ARCHIVE_PREFIX: Final = "papers"
PDF_SIGNATURE: Final = b"%PDF-"


@dataclass(frozen=True, slots=True)
class ArchivedCopy:
    paper: Paper
    content: bytes  # The PDF.


@dataclass(frozen=True, slots=True)
class ImportedPaper:
    paper: Paper
    created: bool  # Otherwise an existing paper was revised.


class PaperService:
    """The team's paper library. Archived copies live in the object store under
    ``papers/``; the database records which papers have one."""

    def __init__(
        self, unit_of_work: UnitOfWorkFactory, store: ObjectStore, fetcher: DocumentFetcher
    ) -> None:
        self._unit_of_work = unit_of_work
        self._store = store
        self._fetcher = fetcher

    async def all(self, tag: str | None = None, kind: PaperKind | None = None) -> Sequence[Paper]:
        async with self._unit_of_work() as uow:
            return await uow.papers.all(tag, kind)

    async def categories(self) -> Sequence[PaperCategory]:
        async with self._unit_of_work() as uow:
            return await uow.papers.categories()

    async def get(self, paper_id: PaperId) -> Paper:
        async with self._unit_of_work() as uow:
            paper = await uow.papers.get(paper_id)
        if paper is None:
            raise PaperNotFoundError(f"No paper {paper_id}")
        return paper

    async def find(self, title: str, year: int) -> Paper:
        async with self._unit_of_work() as uow:
            paper = await uow.papers.find(title, year)
        if paper is None:
            raise PaperNotFoundError(f"No paper {title!r} ({year})")
        return paper

    async def archived_copy(self, paper_id: PaperId) -> ArchivedCopy:
        paper = await self.get(paper_id)
        if paper.archive_key is None:
            raise PaperNotArchivedError(f"{paper.title!r} has no archived copy")
        return ArchivedCopy(paper, await self._store.read(paper.archive_key))

    async def import_papers(
        self, papers: Sequence[Paper], categories: Sequence[PaperCategory] = ()
    ) -> list[ImportedPaper]:
        """Add new papers and revise known ones (matched by title and year), after
        adding or revising the categories they belong to (matched by key)."""
        imported = []
        async with self._unit_of_work() as uow:
            for category in categories:
                existing_category = await uow.papers.get_category(category.key)
                if existing_category is None:
                    await uow.papers.add_category(category)
                else:
                    existing_category.revise(category)
            for paper in papers:
                existing = await uow.papers.find(paper.title, paper.year)
                if existing is None:
                    imported.append(ImportedPaper(await uow.papers.add(paper), created=True))
                else:
                    existing.revise(paper)
                    imported.append(ImportedPaper(existing, created=False))
        return imported

    async def archive(self, paper_id: PaperId) -> Paper | None:
        """Copy the paper's PDF into the store from its preferred official source.
        ``None`` if it has no such source. Raises ``PaperFetchError`` if the download
        fails."""
        paper = await self.get(paper_id)
        source = paper.archive_source
        if source is None or source.pdf_url is None:
            return None
        # No transaction is held across the download and upload.
        try:
            document = await self._fetcher.fetch(source.pdf_url)
        except FetchError as error:
            raise PaperFetchError(str(error)) from error
        # Hosts answer some requests with an HTML landing or login page instead.
        if not document.content.startswith(PDF_SIGNATURE):
            raise PaperFetchError(f"{source.pdf_url} didn't return a PDF")
        return await self._keep(paper, document.content)

    async def archive_copy(self, paper_id: PaperId, content: bytes) -> Paper:
        """Archive a PDF we already hold, such as a local file, replacing any archived
        copy."""
        if not content.startswith(PDF_SIGNATURE):
            raise InvalidPaperCopyError("The copy isn't a PDF")
        return await self._keep(await self.get(paper_id), content)

    async def _keep(self, paper: Paper, content: bytes) -> Paper:
        key = f"{ARCHIVE_PREFIX}/{paper.id}.pdf"
        await self._store.write(key, content, "application/pdf")
        async with self._unit_of_work() as uow:
            stored = await uow.papers.get(paper.id)
            if stored is None:
                raise PaperNotFoundError(f"No paper {paper.id}")
            stored.archive_key = key
        return stored
