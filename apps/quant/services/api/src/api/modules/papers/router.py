import re

from fastapi import APIRouter, Response

from api.modules.users.dependencies import CurrentUser

from .dependencies import PaperServiceDep
from .models import PaperId, PaperKind
from .schemas import PaperCategoryRead, PaperRead

router = APIRouter(prefix="/papers", tags=["papers"])


@router.get("")
async def list_papers(
    _: CurrentUser,
    papers: PaperServiceDep,
    tag: str | None = None,
    kind: PaperKind | None = None,
) -> list[PaperRead]:
    return [PaperRead.of(paper) for paper in await papers.all(tag, kind)]


# Declared before /{paper_id}, which would otherwise try to parse "categories" as an id.
@router.get("/categories")
async def list_categories(_: CurrentUser, papers: PaperServiceDep) -> list[PaperCategoryRead]:
    return [PaperCategoryRead.model_validate(category) for category in await papers.categories()]


@router.get("/{paper_id}")
async def get_paper(paper_id: PaperId, _: CurrentUser, papers: PaperServiceDep) -> PaperRead:
    return PaperRead.of(await papers.get(paper_id))


@router.get("/{paper_id}/pdf", response_class=Response)
async def get_pdf(paper_id: PaperId, _: CurrentUser, papers: PaperServiceDep) -> Response:
    copy = await papers.archived_copy(paper_id)
    # Header values must be ASCII; the title gives a readable name when saved.
    name = re.sub(r"[^A-Za-z0-9]+", "-", f"{copy.paper.year} {copy.paper.title}").strip("-")
    return Response(
        content=copy.content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{name}.pdf"',
            "Cache-Control": "private, max-age=86400",
        },
    )
