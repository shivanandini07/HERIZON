from datetime import datetime, timezone
from sqlalchemy import JSON, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from .config import settings

class Base(DeclarativeBase): pass

class Analysis(Base):
    __tablename__ = "analyses"
    id: Mapped[int] = mapped_column(primary_key=True)
    source: Mapped[str]
    result: Mapped[dict] = mapped_column(JSON)
    answers: Mapped[list] = mapped_column(JSON, default=list)
    versions: Mapped[list] = mapped_column(JSON, default=list)
    created: Mapped[str] = mapped_column(default=lambda: datetime.now(timezone.utc).isoformat())

engine = create_engine(settings.database_url, connect_args={"check_same_thread": False})
Base.metadata.create_all(engine)
Session = sessionmaker(engine, expire_on_commit=False)
