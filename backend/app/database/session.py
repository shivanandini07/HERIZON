from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from ..config import settings


class Base(DeclarativeBase):
    """SQLAlchemy declarative base for all BriefReady ORM models."""


def _make_engine():
    connect_args = {}
    if settings.database_url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
    return create_engine(settings.database_url, connect_args=connect_args, pool_pre_ping=True)


engine = _make_engine()
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def init_db() -> None:
    """Create missing tables and safely add any missing columns without destroying existing records."""
    from ..models import entities  # noqa: F401
    Base.metadata.create_all(bind=engine)

    # Non-destructive column & index migration for existing SQLite/Postgres databases
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    if "project_inputs" in tables:
        cols = {c["name"] for c in inspector.get_columns("project_inputs")}
        if "storage_path" not in cols:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE project_inputs ADD COLUMN storage_path VARCHAR(500)"))
    if "conversation_messages" in tables:
        with engine.begin() as conn:
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_conv_project_created ON conversation_messages (project_id, created_at)"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_conv_id_created ON conversation_messages (conversation_id, created_at)"))


def check_db_health() -> dict:
    """Verify live database connectivity without exposing credentials."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            proj_count = conn.execute(text("SELECT COUNT(*) FROM projects")).scalar() or 0
        return {
            "connected": True,
            "database_backend": "postgresql" if "postgres" in settings.database_url else "sqlite",
            "projects_count": int(proj_count),
        }
    except Exception as exc:
        return {
            "connected": False,
            "database_backend": "postgresql" if "postgres" in settings.database_url else "sqlite",
            "error": f"Database connection failed ({type(exc).__name__}).",
        }


def get_db():
    """FastAPI dependency yielding a database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
