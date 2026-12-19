"""GET /api/health: api, db ve runner durumu. Ayrıntı ya da hata metni dönmez."""
import asyncio
import importlib

from fastapi import APIRouter
from sqlalchemy import text

from app.db import engine

router = APIRouter()


def _db_status() -> str:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return "ok"
    except Exception:
        return "down"


async def _runner_status() -> str:
    try:
        runner_client = importlib.import_module("app.runner_client")
    except ImportError:
        return "missing"  # Talha-Codex'in runner_client.py dosyası henüz yok
    try:
        results = await asyncio.wait_for(runner_client.run_batch(["print(1)"]), timeout=5)
        return "ok" if results and results[0].ok else "down"
    except Exception:
        return "down"


@router.get("/api/health")
async def health() -> dict[str, str]:
    return {"api": "ok", "db": _db_status(), "runner": await _runner_status()}
