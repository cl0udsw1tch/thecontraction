from pathlib import PurePosixPath

from fastapi import APIRouter, Response

from api.modules.users.dependencies import CurrentUser
from trained_models.models import ModelId

from .dependencies import TrainedModelServiceDep
from .schemas import ModelFormatRead, TrainedModelRead

router = APIRouter(prefix="/trained-models", tags=["trained models"])


@router.get("")
async def list_models(
    _: CurrentUser, models: TrainedModelServiceDep, key: str | None = None
) -> list[TrainedModelRead]:
    return [TrainedModelRead.model_validate(model) for model in await models.all(key)]


# Declared before /{model_id}, which would otherwise try to parse "formats" as an id.
@router.get("/formats")
async def list_formats(_: CurrentUser, models: TrainedModelServiceDep) -> list[ModelFormatRead]:
    return [ModelFormatRead.model_validate(plugin) for plugin in models.formats().values()]


@router.get("/{model_id}")
async def get_model(
    model_id: ModelId, _: CurrentUser, models: TrainedModelServiceDep
) -> TrainedModelRead:
    return TrainedModelRead.model_validate(await models.get(model_id))


@router.get("/{model_id}/file", response_class=Response)
async def get_file(model_id: ModelId, _: CurrentUser, models: TrainedModelServiceDep) -> Response:
    file = await models.file(model_id)
    extension = PurePosixPath(file.model.storage_key).suffix
    return Response(
        content=file.content,
        media_type="application/octet-stream",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{file.model.key}-v{file.model.version}{extension}"'
            ),
        },
    )
