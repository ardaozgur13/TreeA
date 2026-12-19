"""SQLite bağlantısı: WAL, busy_timeout 5 sn, yabancı anahtar denetimi.

Veritabanı yolu TREEWAY_DB ortam değişkeninden gelir (varsayılan: data/treeway.db).
Docker'da bu klasör volume'dur (Talha-Codex).
"""
import os
from collections.abc import Iterator
from pathlib import Path

from sqlalchemy import event
from sqlmodel import Session, create_engine

DB_PATH = os.environ.get("TREEWAY_DB", "data/treeway.db")


def _make_engine(path: str):
    if path != ":memory:":
        Path(path).parent.mkdir(parents=True, exist_ok=True)
    eng = create_engine(
        f"sqlite:///{path}",
        connect_args={"check_same_thread": False, "timeout": 5},
    )

    @event.listens_for(eng, "connect")
    def _pragmas(dbapi_conn, _record):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA journal_mode=WAL")
        cur.execute("PRAGMA busy_timeout=5000")
        cur.execute("PRAGMA foreign_keys=ON")
        cur.execute("PRAGMA synchronous=NORMAL")
        cur.close()

    return eng


engine = _make_engine(DB_PATH)


def get_session() -> Iterator[Session]:
    """FastAPI bağımlılığı: istek başına bir oturum. LLM beklenirken oturum açık tutulmaz."""
    with Session(engine) as session:
        yield session


def init_db() -> None:
    """Tabloları açar (yoksa). Uygulama açılışında ve seed'de çağrılır."""
    from sqlmodel import SQLModel

    from app import models  # noqa: F401  tabloları kaydeder

    SQLModel.metadata.create_all(engine)
    _add_missing_columns()


# Sonradan eklenen sütunlar: create_all var olan tabloya sütun eklemez. (tablo, sütun, SQL tipi)
_LATE_COLUMNS = [("users", "title", "VARCHAR")]


def _add_missing_columns() -> None:
    from sqlalchemy import text

    with engine.begin() as conn:
        for table, column, sql_type in _LATE_COLUMNS:
            have = {row[1] for row in conn.execute(text(f"PRAGMA table_info({table})"))}
            if column not in have:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {sql_type}"))
