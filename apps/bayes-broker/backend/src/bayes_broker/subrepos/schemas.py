from typing import Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from bayes_broker.schema_types import CommitSha, Slug

from .models import SubRepo

# The manifest format (see subrepos/manifest.py): a JSON object with "repos".


class SubRepoEntry(BaseModel):
    model_config = ConfigDict(extra="forbid")

    key: Slug
    url: str = Field(pattern=r"^https://\S+$")
    commit: CommitSha
    description: str | None = None
    license: str | None = None

    @classmethod
    def of(cls, repo: SubRepo) -> Self:
        return cls(
            key=repo.key,
            url=repo.url,
            commit=repo.commit,
            description=repo.description,
            license=repo.license,
        )

    def to_repo(self) -> SubRepo:
        return SubRepo(
            key=self.key,
            url=self.url,
            commit=self.commit,
            description=self.description,
            license=self.license,
        )


class Manifest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    repos: list[SubRepoEntry]

    @model_validator(mode="after")
    def _unique_keys(self) -> Self:
        keys = [repo.key for repo in self.repos]
        if len(keys) != len(set(keys)):
            raise ValueError("repo keys must be unique")
        return self
