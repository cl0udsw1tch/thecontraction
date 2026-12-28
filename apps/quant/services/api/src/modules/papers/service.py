from collections.abc import Sequence
from dataclasses import dataclass
from typing import Final

from persistence.db.interface import TransactionScope
from persistence.storage.interface import ObjectStore

from .download import download
from .errors import (
    InvalidPaperCopyError,
    PaperFetchError,
    PaperNotArchivedError,
    PaperNotFoundError,
)
from .models import Paper, PaperCategory, PaperId, PaperKind
from .repository import PaperRepository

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

    def __init__(self, repository: TransactionScope[PaperRepository], store: ObjectStore) -> None:
        self._repository = repository
        self._store = store

    async def all(self, tag: str | None = None, kind: PaperKind | None = None) -> Sequence[Paper]:
        async with self._repository() as repository:
            return await repository.all(tag, kind)

    async def categories(self) -> Sequence[PaperCategory]:
        async with self._repository() as repository:
            return await repository.categories()

    async def get(self, paper_id: PaperId) -> Paper:
        async with self._repository() as repository:
            paper = await repository.get(paper_id)
        if paper is None:
            raise PaperNotFoundError(f"No paper {paper_id}")
        return paper

    async def find(self, title: str, year: int) -> Paper:
        async with self._repository() as repository:
            paper = await repository.find(title, year)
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
        async with self._repository() as repository:
            for category in categories:
                existing_category = await repository.get_category(category.key)
                if existing_category is None:
                    await repository.add_category(category)
                else:
                    existing_category.revise(category)
            for paper in papers:
                existing = await repository.find(paper.title, paper.year)
                if existing is None:
                    imported.append(ImportedPaper(await repository.add(paper), created=True))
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
        content = await download(source.pdf_url)
        # Hosts answer some requests with an HTML landing or login page instead.
        if not content.startswith(PDF_SIGNATURE):
            raise PaperFetchError(f"{source.pdf_url} didn't return a PDF")
        return await self._keep(paper, content)

    async def archive_copy(self, paper_id: PaperId, content: bytes) -> Paper:
        """Archive a PDF we already hold, such as a local file, replacing any archived
        copy."""
        if not content.startswith(PDF_SIGNATURE):
            raise InvalidPaperCopyError("The copy isn't a PDF")
        return await self._keep(await self.get(paper_id), content)

    async def _keep(self, paper: Paper, content: bytes) -> Paper:
        key = f"{ARCHIVE_PREFIX}/{paper.id}.pdf"
        await self._store.write(key, content, "application/pdf")
        async with self._repository() as repository:
            stored = await repository.get(paper.id)
            if stored is None:
                raise PaperNotFoundError(f"No paper {paper.id}")
            stored.archive_key = key
        return stored
