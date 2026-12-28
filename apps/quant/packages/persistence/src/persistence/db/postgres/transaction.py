from sqlalchemy.ext.asyncio import AsyncSession

from persistence.db.interface import Transaction


class PostgresTransaction(Transaction):
    """One SQLAlchemy session inside ``session.begin()``."""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session


def session_of(transaction: Transaction) -> AsyncSession:
    """The session behind a Postgres transaction, for a feature's Postgres repository."""
    if not isinstance(transaction, PostgresTransaction):
        raise TypeError(f"Postgres repositories need a Postgres transaction, got {transaction!r}")
    return transaction.session
