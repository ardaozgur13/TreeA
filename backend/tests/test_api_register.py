"""POST /api/auth/register: öğrenci hesabı açar, kurallara uymayanı reddeder."""
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app.api import auth as auth_api
from app.db import engine
from app.main import create_app
from app.models import User


def _client():
    return TestClient(create_app())


def test_register_creates_student_and_logs_in():
    with _client() as c:
        r = c.post("/api/auth/register", json={"username": "Deniz_01", "password": "Agac-2026x", "display_name": "  Deniz  "})
        assert r.status_code == 201
        body = r.json()
        assert body["display_name"] == "Deniz" and body["can_view_trace"] is False and body["active_course_id"] is None
        with Session(engine) as db:
            user = db.exec(select(User).where(User.username == "deniz_01")).one()
            assert user.role == "student" and user.password_hash != "Agac-2026x"
        login = c.post("/api/auth/login", json={"username": "deniz_01", "password": "Agac-2026x"})
        assert login.status_code == 200
        assert c.get("/api/trace", headers={"Authorization": f"Bearer {body['token']}"}).status_code == 403


def test_register_rejects_taken_and_invalid():
    with _client() as c:
        ok = {"username": "ece_k", "password": "uzun-sifre-1", "display_name": "Ece"}
        assert c.post("/api/auth/register", json=ok).status_code == 201
        assert c.post("/api/auth/register", json={**ok, "username": "ECE_K"}).status_code == 409
        assert c.post("/api/auth/register", json={**ok, "username": "ab"}).status_code == 422
        assert c.post("/api/auth/register", json={**ok, "username": "ece k2"}).status_code == 422
        assert c.post("/api/auth/register", json={**ok, "username": "ece_k3", "password": "1234567"}).status_code == 422
        assert c.post("/api/auth/register", json={**ok, "username": "ece_k4", "display_name": "<b>"}).status_code == 422
        assert c.post("/api/auth/register", json={**ok, "username": "ece_k5", "role": "admin"}).status_code == 422


def test_register_rate_limited(monkeypatch):
    monkeypatch.setattr(auth_api, "REGISTER_LIMIT", 2)
    monkeypatch.setattr(auth_api, "_register_times", auth_api.deque())
    with _client() as c:
        codes = [c.post("/api/auth/register", json={"username": f"limit_{i}", "password": "uzun-sifre-1",
                                                    "display_name": "Ad"}).status_code for i in range(3)]
    assert codes == [201, 201, 429]
