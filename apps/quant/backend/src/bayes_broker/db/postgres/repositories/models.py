from collections.abc import Sequence
from typing import override

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from bayes_broker.db.postgres.tables import trained_models
from bayes_broker.models.errors import ModelVersionConflictError
from bayes_broker.models.models import ModelId, TrainedModel
from bayes_broker.models.repository import ModelRepository


class PostgresModelRepository(ModelRepository):
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @override
    async def all(self, key: str | None = None) -> Sequence[TrainedModel]:
        statement = select(TrainedModel).order_by(
            trained_models.c.key, trained_models.c.version.desc()
        )
        if key is not None:
            statement = statement.where(trained_models.c.key == key)
        return (await self._session.scalars(statement)).all()

    @override
    async def get(self, model_id: ModelId) -> TrainedModel | None:
        return await self._session.get(TrainedModel, model_id)

    @override
    async def latest_version(self, key: str) -> int | None:
        statement = select(func.max(trained_models.c.version)).where(trained_models.c.key == key)
        version: int | None = await self._session.scalar(statement)
        return version

    @override
    async def add(self, model: TrainedModel) -> TrainedModel:
        self._session.add(model)
        try:
            await self._session.flush()
        except IntegrityError as error:
            # The unique (key, version) constraint is the race-free check: two
            # registrations of one key can both read the same latest version.
            raise ModelVersionConflictError(
                f"{model.key} v{model.version} was registered by another request; retry"
            ) from error
        return model
