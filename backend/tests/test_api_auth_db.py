"""API-3 ve API-4: tablolar, WAL, benzersiz alanlar, token ve load_history."""
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session

from app import auth
from app.db import engine, init_db
from app.models import Attempt, ConceptRow, Course, Level, MasteryRow, Step, User


@pytest.fixture()
def session():
    init_db()
    with Session(engine) as s:
        yield s
        s.rollback()


def make_user(s: Session, name: str, role: str = "student") -> User:
    u = User(username=name, password_hash=auth.hash_password("dogru-sifre"), display_name=name, role=role)
    s.add(u)
    s.commit()
    return u


def test_wal_and_busy_timeout():
    init_db()
    with engine.connect() as c:
        assert c.execute(text("PRAGMA journal_mode")).scalar() == "wal"
        assert c.execute(text("PRAGMA busy_timeout")).scalar() == 5000


def test_unique_username(session):
    make_user(session, "u_unique")
    session.add(User(username="u_unique", password_hash="x", display_name="x"))
    with pytest.raises(IntegrityError):
        session.commit()


def _course_level_step(s, user):
    c = Course(user_id=user.id, topic="t")
    s.add(c); s.commit()
    lv = Level(course_id=c.id, seq=1)
    s.add(lv); s.commit()
    st = Step(level_id=lv.id, idx=0, role="new", concept_key="lists")
    s.add(st); s.commit()
    return c, lv, st


def test_unique_level_seq_and_step_idx(session):
    u = make_user(session, "u_seq")
    c, lv, st = _course_level_step(session, u)
    session.add(Level(course_id=c.id, seq=1))
    with pytest.raises(IntegrityError):
        session.commit()
    session.rollback()
    session.add(Step(level_id=lv.id, idx=0, role="new", concept_key="x"))
    with pytest.raises(IntegrityError):
        session.commit()


def test_unique_attempt_per_step_and_request(session):
    u = make_user(session, "u_att")
    _, _, st = _course_level_step(session, u)
    session.add(Attempt(user_id=u.id, step_id=st.id, concept_key="lists", request_id="r-12345678"))
    session.commit()
    session.add(Attempt(user_id=u.id, step_id=st.id, concept_key="lists", request_id="r-other-1"))
    with pytest.raises(IntegrityError):
        session.commit()


def test_password_hash_and_same_failure():
    h = auth.hash_password("dogru-sifre")
    assert auth.verify_password("dogru-sifre", h)
    assert not auth.verify_password("yanlis", h)
    assert not auth.verify_password("dogru-sifre", None)  # kullanıcı yok


def _app():
    app = FastAPI()

    @app.get("/me")
    def me(user: User = Depends(auth.current_user)):
        return {"id": user.id}

    return app


def test_current_user_tokens(session):
    u = make_user(session, "u_tok")
    c = TestClient(_app())
    ok = c.get("/me", headers={"Authorization": f"Bearer {auth.create_token(u.id)}"})
    assert ok.status_code == 200 and ok.json()["id"] == u.id
    assert c.get("/me").status_code == 401

    old = datetime.now(timezone.utc) - timedelta(hours=13)
    expired = auth.create_token(u.id, now=old)
    assert c.get("/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401

    tampered = auth.create_token(u.id)[:-3] + "abc"
    assert c.get("/me", headers={"Authorization": f"Bearer {tampered}"}).status_code == 401

    none_alg = jwt.encode({"sub": u.id, "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
                          key=None, algorithm="none")
    assert c.get("/me", headers={"Authorization": f"Bearer {none_alg}"}).status_code == 401

    other_secret = jwt.encode({"sub": u.id, "exp": datetime.now(timezone.utc) + timedelta(hours=1)},
                              "x" * 40, algorithm="HS256")
    assert c.get("/me", headers={"Authorization": f"Bearer {other_secret}"}).status_code == 401


def test_load_history_empty_and_filled(session):
    u = make_user(session, "u_hist")
    h = auth.load_history(session, u)
    assert h.attempts == [] and h.level_finished_at == [] and h.concepts_total == 0

    c, lv, st = _course_level_step(session, u)
    for i, k in enumerate(["operators", "lists", "functions"]):
        session.add(ConceptRow(course_id=c.id, key=k, name=k, order_index=i))
    session.add(MasteryRow(course_id=c.id, concept_key="operators", status="review", score=80))
    session.add(MasteryRow(course_id=c.id, concept_key="lists", status="learning", score=60))
    session.add(MasteryRow(course_id=c.id, concept_key="functions", status="unseen"))
    session.add(Attempt(user_id=u.id, step_id=st.id, concept_key="lists", correct=True, xp=10,
                        duration_ms=1000, request_id="r-hist-0001"))
    lv.status, lv.finished_at = "done", datetime(2026, 12, 19, 13, 0, tzinfo=timezone.utc)
    session.add(lv)
    session.commit()
    h = auth.load_history(session, u)
    assert [a.concept for a in h.attempts] == ["lists"] and h.attempts[0].xp == 10
    assert len(h.level_finished_at) == 1
    assert (h.concepts_seen, h.concepts_total) == (2, 3)


def test_owned_course_404_for_other_user(session):
    from fastapi import HTTPException
    a, b = make_user(session, "u_own_a"), make_user(session, "u_own_b")
    c, _, st = _course_level_step(session, a)
    assert auth.owned_course(session, a, c.id).id == c.id
    with pytest.raises(HTTPException) as e:
        auth.owned_course(session, b, c.id)
    assert e.value.status_code == 404
    with pytest.raises(HTTPException) as e:
        auth.owned_step(session, b, st.id)
    assert e.value.status_code == 404
