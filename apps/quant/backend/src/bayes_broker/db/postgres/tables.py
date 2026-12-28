"""Postgres schema, and the mapping of domain entities onto it.

Entities stay plain dataclasses that know nothing about SQLAlchemy; they're mapped
imperatively here, so every Postgres-specific detail lives in this plugin. Alembic
migrations are generated from ``metadata``.
"""

from typing import Final

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Double,
    Float,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    SmallInteger,
    String,
    Table,
    Text,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import registry

from bayes_broker.backtesting.models import BacktestRun, BacktestRunResult, BacktestStatus
from bayes_broker.configuration.models import SINGLETON_ID, AppConfiguration
from bayes_broker.models.models import ModelOrigin, TrainedModel
from bayes_broker.paper_trading.models import PaperTradingSession, PaperTradingStatus
from bayes_broker.papers.models import Paper, PaperCategory, PaperKind, SummaryBasis
from bayes_broker.users.models import User
from bayes_broker.watchlist.models import TrackedTicker

from .types import enum_column

# Deterministic constraint names so Alembic autogenerate produces stable diffs.
metadata: Final = MetaData(
    naming_convention={
        "ix": "ix_%(column_0_label)s",
        "uq": "uq_%(table_name)s_%(column_0_name)s",
        "ck": "ck_%(table_name)s_%(constraint_name)s",
        "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
        "pk": "pk_%(table_name)s",
    }
)

# Vendor keys come from plugins, so they're plain strings: adding a vendor needs no
# migration. They're validated against the discovered plugins by the services.
_VENDOR_KEY_LENGTH: Final = 64


def _created_at() -> Column[object]:
    return Column("created_at", DateTime(timezone=True), server_default=func.now(), nullable=False)


users: Final = Table(
    "users",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("email", String(320), nullable=False, unique=True),
    Column("display_name", String(120), nullable=False),
    _created_at(),
)

app_configuration: Final = Table(
    "app_configuration",
    metadata,
    Column("id", SmallInteger, primary_key=True),
    Column("backtest_vendor", String(_VENDOR_KEY_LENGTH), nullable=False),
    Column("paper_trading_vendor", String(_VENDOR_KEY_LENGTH)),
    Column("default_initial_cash", Integer, nullable=False),
    Column("updated_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    Column("updated_by_id", Uuid, ForeignKey("users.id", ondelete="SET NULL")),
    CheckConstraint(f"id = {SINGLETON_ID}", name="single_row"),
    CheckConstraint("default_initial_cash > 0", name="positive_initial_cash"),
)

backtest_runs: Final = Table(
    "backtest_runs",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("created_by_id", Uuid, ForeignKey("users.id"), nullable=False, index=True),
    Column("algorithm_key", String(64), nullable=False),
    Column("parameters", JSONB, nullable=False),
    Column("vendor", String(_VENDOR_KEY_LENGTH), nullable=False),
    Column("engine_handle", String(255)),
    Column(
        "status",
        enum_column(BacktestStatus, "backtest_status"),
        nullable=False,
        index=True,
    ),
    Column("progress", Float, nullable=False),
    Column("start_date", Date, nullable=False),
    Column("end_date", Date, nullable=False),
    Column("initial_cash", Integer, nullable=False),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("finished_at", DateTime(timezone=True)),
    _created_at(),
    CheckConstraint("end_date > start_date", name="date_range"),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
    CheckConstraint("progress >= 0 AND progress <= 1", name="progress_fraction"),
)

# Headline statistics are columns so runs can be sorted and compared in SQL; the
# curve and fills are immutable documents always read whole, so JSONB.
backtest_results: Final = Table(
    "backtest_results",
    metadata,
    Column("run_id", Uuid, ForeignKey("backtest_runs.id", ondelete="CASCADE"), primary_key=True),
    Column("total_return", Double),
    Column("cagr", Double),
    Column("sharpe_ratio", Double),
    Column("sortino_ratio", Double),
    Column("max_drawdown", Double),
    Column("win_rate", Double),
    Column("total_orders", Integer),
    Column("extra_statistics", JSONB, nullable=False),
    Column("equity_curve", JSONB, nullable=False),
    Column("fills", JSONB, nullable=False),
)

paper_trading_sessions: Final = Table(
    "paper_trading_sessions",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("created_by_id", Uuid, ForeignKey("users.id"), nullable=False, index=True),
    Column("algorithm_key", String(64), nullable=False),
    Column("parameters", JSONB, nullable=False),
    Column("vendor", String(_VENDOR_KEY_LENGTH), nullable=False),
    Column("engine_handle", String(255)),
    Column(
        "status",
        enum_column(PaperTradingStatus, "paper_trading_status"),
        nullable=False,
        index=True,
    ),
    Column("initial_cash", Integer, nullable=False),
    Column("error", Text),
    Column("started_at", DateTime(timezone=True)),
    Column("stopped_at", DateTime(timezone=True)),
    _created_at(),
    CheckConstraint("initial_cash > 0", name="positive_initial_cash"),
)

tracked_tickers: Final = Table(
    "tracked_tickers",
    metadata,
    Column("symbol", String(16), primary_key=True),
    Column("added_by_id", Uuid, ForeignKey("users.id", ondelete="SET NULL")),
    Column("added_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
)

paper_categories: Final = Table(
    "paper_categories",
    metadata,
    Column("key", String(64), primary_key=True),
    Column("name", Text, nullable=False),
    Column("description", Text),
    Column("position", SmallInteger, nullable=False),
)

# Links are an ordered list always read and written whole, so JSONB. Tags are a text
# array with a GIN index, so filtering by tag is an indexed containment query.
papers: Final = Table(
    "papers",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("title", Text, nullable=False),
    Column("authors", ARRAY(Text), nullable=False),
    Column("year", SmallInteger, nullable=False),
    Column("kind", enum_column(PaperKind, "paper_kind"), nullable=False, server_default="paper"),
    Column("journal", Text),
    Column("publisher", Text),
    Column("edition", Text),
    Column("covers", Text),
    Column("free", Boolean, nullable=False),
    Column("start_here", Boolean, nullable=False),
    Column("fallback", Text),
    Column("links", JSONB, nullable=False),
    Column("category_key", String(64), ForeignKey("paper_categories.key", ondelete="SET NULL")),
    Column("tags", ARRAY(Text), nullable=False, server_default="{}"),
    Column("summary", Text),
    Column("summary_basis", enum_column(SummaryBasis, "summary_basis")),
    Column("archive_key", String(255)),
    Column("added_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    UniqueConstraint("title", "year"),
    Index("ix_papers_tags", "tags", postgresql_using="gin"),
)

# The format is a plugin key, so a plain string rather than a CHECK-constrained enum:
# adding a format plugin needs no migration. Versions count up from 1 within a key.
trained_models: Final = Table(
    "trained_models",
    metadata,
    Column("id", Uuid, primary_key=True),
    Column("key", String(64), nullable=False),
    Column("version", Integer, nullable=False),
    Column("name", Text, nullable=False),
    Column("description", Text),
    Column("format", String(32), nullable=False),
    Column("origin", enum_column(ModelOrigin, "model_origin"), nullable=False),
    Column("sha256", String(64), nullable=False),
    Column("size_bytes", BigInteger, nullable=False),
    Column("storage_key", String(255), nullable=False),
    Column("source_repo", String(64)),
    Column("source_commit", String(40)),
    Column("source_path", Text),
    Column("trained_at", DateTime(timezone=True)),
    Column("parameters", JSONB, nullable=False, server_default="{}"),
    Column("metrics", JSONB, nullable=False, server_default="{}"),
    Column("registered_at", DateTime(timezone=True), server_default=func.now(), nullable=False),
    UniqueConstraint("key", "version"),
    CheckConstraint("version > 0", name="positive_model_version"),
)

_registry: Final = registry(metadata=metadata)


def map_entities() -> None:
    """Map domain entities onto the tables. Idempotent."""
    if _registry.mappers:
        return
    _registry.map_imperatively(User, users)
    _registry.map_imperatively(AppConfiguration, app_configuration)
    _registry.map_imperatively(BacktestRun, backtest_runs)
    _registry.map_imperatively(BacktestRunResult, backtest_results)
    _registry.map_imperatively(PaperTradingSession, paper_trading_sessions)
    _registry.map_imperatively(TrackedTicker, tracked_tickers)
    _registry.map_imperatively(PaperCategory, paper_categories)
    _registry.map_imperatively(Paper, papers)
    _registry.map_imperatively(TrainedModel, trained_models)
