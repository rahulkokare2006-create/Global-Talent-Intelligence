"""
Shared SQLite database configuration for Global-Talent-Intelligence.

All domain modules (assessment, ranking, professional, recruitment) must import
`Base` and `get_db` from this module so that every feature reads from and writes
to the single shared SQLite database stored in `data/talent_intelligence.db`.
"""

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, declarative_base, sessionmaker

# Resolve project root (<repo>/Global-Talent-Intelligence) and shared data directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)

DATABASE_PATH = DATA_DIR / "talent_intelligence.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH.as_posix()}"

# `check_same_thread=False` is required for FastAPI concurrent request handling with SQLite.
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)


@event.listens_for(engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
    """Enforce foreign-key constraints across all SQLite connections."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON;")
    cursor.close()


SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Shared declarative base for all module SQLAlchemy models
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a scoped SQLAlchemy database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """
    Create all registered SQLAlchemy tables in the shared SQLite database.

    Module models should be imported prior to calling `init_db()` so their
    tables are registered on `Base.metadata`.
    """
    Base.metadata.create_all(bind=engine)
