"""API-2: /api/health ve uygulamanın güvenli açılışı."""
import os

import pytest
from fastapi.testclient import TestClient


def test_health_ok():
    from app.main import app
    r = TestClient(app).get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["api"] == "ok" and body["db"] == "ok"
    assert body["runner"] in {"ok", "down", "missing"}


def test_refuses_short_secret(monkeypatch):
    import app.main as main
    monkeypatch.setenv("JWT_SECRET", "kisa")
    with pytest.raises(RuntimeError):
        main.create_app()
    monkeypatch.delenv("JWT_SECRET")
    with pytest.raises(RuntimeError):
        main.create_app()


def test_docs_closed_in_prod(monkeypatch):
    import app.main as main
    monkeypatch.setenv("TREEWAY_ENV", "prod")
    c = TestClient(main.create_app())
    assert c.get("/api/docs").status_code == 404
    assert c.get("/api/openapi.json").status_code == 404
    assert c.get("/docs").status_code == 404


def test_body_limit():
    from app.main import app
    r = TestClient(app).post("/api/health", content=b"x" * (16 * 1024 + 1))
    assert r.status_code == 413
