from datetime import datetime, timezone

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel, Session, create_engine

from app.api import me
from app.auth import create_token
from app.db import get_session
from app.models import Attempt, ConceptRow, Course, Level, MasteryRow, Step, User
from contracts.catalog import CONCEPTS, forbidden_in


@pytest.fixture()
def engine():
    db = create_engine("sqlite://", connect_args={"check_same_thread": False},
                       poolclass=StaticPool)
    SQLModel.metadata.create_all(db)
    with Session(db) as session:
        for key, name in [("a", "Deniz"), ("b", "Ekin")]:
            session.add(User(id=key, username=key, display_name=name, password_hash=""))
        session.commit()
    yield db
    db.dispose()


@pytest.fixture()
def client(engine):
    def sessions():
        with Session(engine) as session:
            yield session

    app = FastAPI()
    app.include_router(me.router)
    app.dependency_overrides[get_session] = sessions
    with TestClient(app) as client:
        client.headers["Authorization"] = f"Bearer {create_token('a')}"
        yield client


def check_public(value):
    if isinstance(value, dict):
        assert value.keys().isdisjoint({
            "role", "score", "before", "after", "misconception", "option_tags",
            "misconception_tag", "misconception_tags",
        })
        for item in value.values():
            check_public(item)
    elif isinstance(value, list):
        for item in value:
            check_public(item)
    elif isinstance(value, str):
        assert not forbidden_in(value)


def test_auth_required(client):
    del client.headers["Authorization"]
    assert client.get("/api/me/profile").status_code == 401
    assert client.patch("/api/me", json={"display_name": "Ada"}).status_code == 401


@pytest.mark.parametrize("role", ["student", "jury", "stage", "demo_copy", "admin"])
def test_empty_profile_and_trace(client, engine, role):
    with Session(engine) as session:
        session.get(User, "a").role = role
        session.commit()
    response = client.get("/api/me/profile")
    assert response.status_code == 200
    data = response.json()
    check_public(data)
    assert data["can_view_trace"] is (role != "student")
    assert data["goal"] is None and data["step_count"] is None
    assert data["concepts"] == [] and set(data["stats"].values()) == {0}
    assert len(data["badges"]) == 12 and not any(b["earned"] for b in data["badges"])


def add_course(session, owner, topic, xp):
    course = Course(user_id=owner, topic=topic, step_count=4, status="active")
    session.add(course)
    session.flush()
    for i in reversed(range(4)):
        key, name, parents, tags = CONCEPTS[i]
        session.add(ConceptRow(course_id=course.id, key=key, name=name, order_index=i,
                               prerequisites=parents, misconception_tags=tags))
        if owner == "b" or i:
            session.add(MasteryRow(course_id=course.id, concept_key=key,
                                   status="learning", score=90 if owner == "b" else [0, 39, 40, 85][i]))
    level = Level(course_id=course.id, seq=1, status="done", finished_at=datetime.now(timezone.utc))
    session.add(level)
    session.flush()
    step = Step(level_id=level.id, idx=1, role="review", concept_key="loops")
    session.add(step)
    session.flush()
    session.add(Attempt(user_id=owner, step_id=step.id, concept_key="loops",
                        xp=xp, correct=True, request_id="request-test"))


def test_course_and_attempt_isolation(client, engine):
    with Session(engine) as session:
        add_course(session, "a", "Python", 10)
        add_course(session, "b", "Başka konu", 5)
        session.commit()
    response = client.get("/api/me/profile")
    assert response.status_code == 200
    data = response.json()
    check_public(data)
    assert (data["goal"], data["step_count"]) == ("Python", 4)
    assert [c["key"] for c in data["concepts"]] == [c[0] for c in CONCEPTS[:4]]
    assert [c["leaf_level"] for c in data["concepts"]] == [0, 1, 2, 3]
    assert data["concepts"][2]["prerequisites"] == CONCEPTS[2][2]
    stats = data["stats"]
    assert stats["answered"] == stats["levels_done"] == stats["correct"] == 1
    assert stats["xp"] == 10 and stats["concepts_seen"] == 3 and stats["concepts_total"] == 4


def users(engine):
    with Session(engine) as session:
        return [session.get(User, key).model_dump() for key in ("a", "b")]


def test_patch_persists_only_current_user(client, engine):
    before, other = users(engine)
    response = client.patch("/api/me", json={"display_name": "  Çağla" + " " * 24 + "Şen ",
                                             "avatar": "bird"})
    assert response.status_code == 200
    data = response.json()
    check_public(data)
    assert (data["display_name"], data["avatar"]) == ("Çağla Şen", "bird")
    for body in [{}, {"display_name": None}, {"avatar": None}]:
        assert client.patch("/api/me", json=body).json() == data
    assert users(engine) == [{**before, "display_name": "Çağla Şen", "avatar": "bird"}, other]


@pytest.mark.parametrize("field", ["role", "xp", "id", "username", "user_id"])
def test_unknown_fields_rejected(client, engine, field):
    before = users(engine)
    value = {"role": "admin", "xp": 100}.get(field, "b")
    response = client.patch("/api/me", json={field: value, "display_name": "Ada"})
    assert response.status_code == 422
    assert users(engine) == before


@pytest.mark.parametrize("name", [
    "<script>", "Ada>", "<Ada", "A\x00da", "Ada\n", "A\tda", "A\u202eda",
    "A\u200bda", "   ", "A" * 25, "A", "  A  ",
])
def test_invalid_name(client, engine, name):
    before = users(engine)
    response = client.patch("/api/me", json={"display_name": name, "avatar": "bird"})
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert users(engine) == before


def test_invalid_avatar(client, engine):
    before = users(engine)
    response = client.patch("/api/me", json={"display_name": "Ada", "avatar": "unknown"})
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert users(engine) == before
