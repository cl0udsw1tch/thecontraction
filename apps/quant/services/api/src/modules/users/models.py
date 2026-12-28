import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import NewType

UserId = NewType("UserId", uuid.UUID)


# Entities are plain dataclasses that know nothing about storage; each database
# plugin maps them its own way. eq=False keeps identity semantics, which ORM
# identity maps rely on.
@dataclass(eq=False, kw_only=True)
class User:
    email: str  # Stored lowercased (see UserService.register) so uniqueness is case-insensitive.
    display_name: str
    id: UserId = field(default_factory=lambda: UserId(uuid.uuid4()))
    created_at: datetime = field(default_factory=lambda: datetime.now(UTC))
