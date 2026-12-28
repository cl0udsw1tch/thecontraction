import hashlib
import uuid
from collections.abc import Mapping, Sequence
from dataclasses import asdict, dataclass
from typing import Final

from core.plugins import PluginNotFoundError
from persistence.db.interface import TransactionScope
from persistence.storage.interface import ObjectStore

from .errors import InvalidModelError, ModelFileMismatchError, ModelNotFoundError
from .formats.interface import ModelFormatPlugin
from .formats.manager import model_format, model_formats
from .models import ModelId, ModelOrigin, ModelSpec, TrainedModel
from .repository import ModelRepository

STORAGE_PREFIX: Final = "models"


@dataclass(frozen=True, slots=True)
class ModelFile:
    model: TrainedModel
    content: bytes  # Verified against the model's SHA-256.


class TrainedModelService:
    """Trained model files and their metadata. Files live in the object store under
    ``models/``; the database records what each one is and where it came from."""

    def __init__(self, repository: TransactionScope[ModelRepository], store: ObjectStore) -> None:
        self._repository = repository
        self._store = store

    def formats(self) -> Mapping[str, ModelFormatPlugin]:
        return model_formats()

    async def all(self, key: str | None = None) -> Sequence[TrainedModel]:
        async with self._repository() as repository:
            return await repository.all(key)

    async def get(self, model_id: ModelId) -> TrainedModel:
        async with self._repository() as repository:
            model = await repository.get(model_id)
        if model is None:
            raise ModelNotFoundError(f"No model {model_id}")
        return model

    async def register(self, spec: ModelSpec, content: bytes) -> TrainedModel:
        """Store ``content`` as the next version of ``spec.key``."""
        file_format = self._format(spec.format)
        # Pickle-based files run code when loaded, so they're accepted only from us,
        # with a record of what trained them; the SHA-256 then pins the exact bytes.
        if file_format.runs_code and spec.origin is not ModelOrigin.TRAINED:
            raise InvalidModelError(
                f"{file_format.name} files run code when loaded; only models we trained "
                "may use the format"
            )
        if spec.origin is ModelOrigin.TRAINED and not (spec.source_commit and spec.source_path):
            raise InvalidModelError("A model we trained needs its source commit and path")
        problem = file_format.problem(content)
        if problem is not None:
            raise InvalidModelError(f"The file {problem}")
        model_id = ModelId(uuid.uuid4())
        storage_key = f"{STORAGE_PREFIX}/{model_id}{file_format.extension}"
        # The file is written before the transaction opens, so none is held across the
        # upload. A lost version race leaves an unreferenced object, never a row
        # without its file.
        await self._store.write(storage_key, content, "application/octet-stream")
        async with self._repository() as repository:
            model = TrainedModel(
                **asdict(spec),
                id=model_id,
                version=(await repository.latest_version(spec.key) or 0) + 1,
                sha256=hashlib.sha256(content).hexdigest(),
                size_bytes=len(content),
                storage_key=storage_key,
            )
            return await repository.add(model)

    async def file(self, model_id: ModelId) -> ModelFile:
        """The model's file, refused if it no longer matches its recorded SHA-256."""
        model = await self.get(model_id)
        content = await self._store.read(model.storage_key)
        if hashlib.sha256(content).hexdigest() != model.sha256:
            raise ModelFileMismatchError(
                f"The stored file of {model.key} v{model.version} doesn't match its SHA-256"
            )
        return ModelFile(model, content)

    def _format(self, key: str) -> ModelFormatPlugin:
        try:
            return model_format(key)
        except PluginNotFoundError as error:
            raise InvalidModelError(str(error)) from error
