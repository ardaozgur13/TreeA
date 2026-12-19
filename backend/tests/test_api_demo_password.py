"""Demo girişleri ortak DEMO_PASSWORD ile açılır."""
from fastapi.testclient import TestClient

from app.api import auth
from app.db import init_db
from app.main import app


def _client(monkeypatch, password):
    monkeypatch.setattr(auth, "DEMO_FAIL_DELAY", 0)
    if password is None:
        monkeypatch.delenv("DEMO_PASSWORD", raising=False)
    else:
        monkeypatch.setenv("DEMO_PASSWORD", password)
    init_db()
    return TestClient(app)


def test_right_password_opens_every_demo(monkeypatch):
    with _client(monkeypatch, "agac-dali-42") as c:
        r = c.post("/api/auth/demo", json={"template": "jury", "password": "agac-dali-42"})
        assert r.status_code == 200 and r.json()["token"]


def test_wrong_or_missing_password_is_401(monkeypatch):
    with _client(monkeypatch, "agac-dali-42") as c:
        for body in ({"template": "jury", "password": "yanlis"}, {"template": "ayse"},
                     {"template": "mehmet", "password": ""}):
            r = c.post("/api/auth/demo", json=body)
            assert r.status_code == 401 and r.json()["detail"] == auth.BAD_DEMO_PASSWORD


def test_prod_without_password_keeps_demo_closed(monkeypatch):
    monkeypatch.setenv("TREEWAY_ENV", "prod")
    with _client(monkeypatch, None) as c:
        r = c.post("/api/auth/demo", json={"template": "jury", "password": "x"})
        assert r.status_code == 503


def test_unknown_field_still_422(monkeypatch):
    with _client(monkeypatch, None) as c:
        assert c.post("/api/auth/demo", json={"template": "jury", "x": 1}).status_code == 422
