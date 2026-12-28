"""Pydantic field types shared by the feature modules' schemas."""

from typing import Annotated

from pydantic import Field

# kebab-case, e.g. "price-impact" or "order-flow-and-price-impact".
Slug = Annotated[str, Field(pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$", max_length=64)]

# A full git commit hash.
CommitSha = Annotated[str, Field(pattern=r"^[0-9a-f]{40}$")]
