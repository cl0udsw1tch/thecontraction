from enum import StrEnum

from sqlalchemy import Enum


def enum_column[E: StrEnum](enum_type: type[E], name: str) -> Enum:
    """Store a ``StrEnum`` by value in a CHECK-constrained VARCHAR.

    Not a native Postgres ENUM: changing a CHECK constraint migrates more simply
    than ``ALTER TYPE``.
    """
    return Enum(
        enum_type,
        name=name,
        native_enum=False,
        create_constraint=True,
        length=32,
        values_callable=lambda members: [member.value for member in members],
        validate_strings=True,
    )
