"""Reading a paper library from disk.

A library is either a JSON file (see ``schemas.LibraryImport``) or a folder holding
``library.json`` and, optionally, ``summaries/*.md``. A summary file starts with front
matter naming its paper::

    ---
    title: Volatility is Rough
    year: 2018
    basis: paper
    ---
    Markdown with $inline$ and $$display$$ LaTeX math...
"""

from dataclasses import dataclass
from pathlib import Path

from pydantic import ValidationError

from .errors import InvalidLibraryError
from .models import SummaryBasis
from .schemas import LibraryImport

LIBRARY_FILE = "library.json"
SUMMARIES_DIR = "summaries"


@dataclass(frozen=True, slots=True)
class Summary:
    basis: SummaryBasis
    markdown: str


@dataclass(frozen=True, slots=True)
class Library:
    contents: LibraryImport
    summaries: dict[tuple[str, int], Summary]  # By (title, year).


def load_library(path: Path) -> Library:
    file = path / LIBRARY_FILE if path.is_dir() else path
    try:
        contents = LibraryImport.model_validate_json(file.read_bytes())
    except (OSError, ValidationError) as error:
        raise InvalidLibraryError(f"{file}: {error}") from error
    summaries: dict[tuple[str, int], Summary] = {}
    folder = path / SUMMARIES_DIR
    if path.is_dir() and folder.is_dir():
        for summary_file in sorted(folder.glob("*.md")):
            title, year, summary = parse_summary(summary_file)
            summaries[(title, year)] = summary
    known = {(paper.title.strip(), paper.year) for paper in contents.papers}
    unmatched = [f"{title} ({year})" for title, year in summaries if (title, year) not in known]
    if unmatched:
        raise InvalidLibraryError(f"Summaries for papers not in the library: {unmatched}")
    return Library(contents, summaries)


def parse_summary(file: Path) -> tuple[str, int, Summary]:
    """The paper a summary file names, and the summary itself."""
    text = file.read_text()
    head, separator, body = text.removeprefix("---\n").partition("\n---\n")
    if not text.startswith("---\n") or not separator:
        raise InvalidLibraryError(f"{file.name}: expected front matter between '---' lines")
    fields = dict(line.split(": ", 1) for line in head.splitlines() if ": " in line)
    try:
        title, year = fields["title"].strip(), int(fields["year"])
        basis = SummaryBasis(fields["basis"].strip())
    except (KeyError, ValueError) as error:
        raise InvalidLibraryError(
            f"{file.name}: front matter needs title, year and basis (paper or secondary)"
        ) from error
    return title, year, Summary(basis, body.strip() + "\n")
