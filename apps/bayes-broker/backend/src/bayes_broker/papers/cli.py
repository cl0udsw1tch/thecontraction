"""Import a paper library, optionally archiving the papers' PDFs.

Usage: ``bayes-broker-import-papers PATH [--pdf TITLE YEAR FILE]... [--archive]``.
PATH is a library folder (``library.json`` plus ``summaries/*.md``; the repo's own is
``papers/``) or a bare JSON file (see ``library.py``). Categories are matched by key and
papers by title and year, so re-importing revises them rather than duplicating them;
the library is the source of truth for everything but the archived copies. ``--pdf``
archives a local copy of a paper's PDF, replacing any archived copy. ``--archive``
copies each paper's PDF from its preferred official source into the object store,
skipping papers that already have a copy.
"""

import argparse
import asyncio
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path

from bayes_broker.db.manager import create_database
from bayes_broker.errors import AppError
from bayes_broker.fetchers.manager import create_fetcher
from bayes_broker.settings import Settings
from bayes_broker.storage.manager import create_store

from .errors import PaperFetchError
from .library import Library, load_library
from .service import PaperService


@dataclass(frozen=True, slots=True)
class LocalCopy:
    title: str
    year: int
    file: Path


async def _import(library: Library, copies: Sequence[LocalCopy], archive: bool) -> None:
    settings = Settings()
    database = create_database(settings.database_backend)
    contents = library.contents
    categories = [c.to_category(position) for position, c in enumerate(contents.categories)]
    papers = []
    for entry in contents.papers:
        summary = library.summaries.get((entry.title.strip(), entry.year))
        papers.append(
            entry.to_paper(summary.markdown, summary.basis) if summary else entry.to_paper()
        )
    try:
        service = PaperService(
            database.unit_of_work,
            create_store(settings.storage_backend),
            create_fetcher(settings.fetcher_backend),
        )
        print(f"{len(categories)} categories")
        for imported in await service.import_papers(papers, categories):
            action = "added  " if imported.created else "revised"
            summarized = "summary" if imported.paper.summary else "       "
            print(f"{action}  {summarized}  {imported.paper.year}  {imported.paper.title}")
        for copy in copies:
            paper = await service.find(copy.title, copy.year)
            await service.archive_copy(paper.id, copy.file.read_bytes())
            print(f"copied   {paper.title} from {copy.file}")
        if not archive:
            return
        for paper in await service.all():
            if paper.archive_key is not None:
                print(f"kept     {paper.title}")
                continue
            try:
                archived = await service.archive(paper.id)
            except PaperFetchError as error:
                print(f"failed   {paper.title}: {error}")
                continue
            status = "archived" if archived else "link only"
            print(f"{status:<8} {paper.title}")
    finally:
        await database.dispose()


def main() -> None:
    parser = argparse.ArgumentParser(description="Import a paper library into Bayes Broker.")
    parser.add_argument("path", type=Path, help="library folder, or a JSON file")
    parser.add_argument(
        "--pdf",
        nargs=3,
        action="append",
        default=[],
        metavar=("TITLE", "YEAR", "FILE"),
        help="archive a local copy of a paper's PDF, replacing any archived copy; repeatable",
    )
    parser.add_argument(
        "--archive", action="store_true", help="copy each paper's official PDF into the store"
    )
    args = parser.parse_args()
    copies = []
    for title, year, file in args.pdf:
        if not year.isdigit():
            parser.error(f"--pdf {title!r}: YEAR must be a year, not {year!r}")
        path = Path(file).expanduser()
        if not path.is_file():
            parser.error(f"--pdf {title!r}: no file at {path}")
        copies.append(LocalCopy(title, int(year), path))
    try:
        asyncio.run(_import(load_library(args.path), copies, args.archive))
    except AppError as error:
        parser.exit(1, f"{error}\n")
