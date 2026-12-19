"""API-11, API-12: seed, sahne şablonu, sahne hesapları ve demo kopyası."""
import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app import orchestrator
from app.auth import create_token
from app.db import engine
from app.main import app
from app.models import Course, User
from app.seed import list_stage, seed

PW = "test-" + "x" * 20


@pytest.fixture()
def env(monkeypatch):
    monkeypatch.setenv("ADMIN_USER", "t_admin")
    monkeypatch.setenv("ADMIN_PASSWORD", PW)
    monkeypatch.setenv("STUDENT_USER", "t_student")
    monkeypatch.setenv("STUDENT_PASSWORD", PW)
    monkeypatch.setenv("JURY_USER", "t_jury")
    monkeypatch.setenv("JURY_PASSWORD", PW)
    monkeypatch.setenv("STAGE_USER_1", "t_stage_a")
    monkeypatch.setenv("STAGE_USER_2", "t_stage_m")
    monkeypatch.setenv("STAGE_PASSWORD", PW)


def test_seed_idempotent_and_scene(env):
    first = seed()
    assert "sahne şablonu: kuruldu" in first or "sahne şablonu: var" in first
    second = seed()
    assert all(line.endswith(": var") for line in second)
    names = [line.split("\t")[0] for line in list_stage()]
    for n in ("t_stage_a", "t_stage_a_b", "t_stage_a_c", "t_stage_m", "t_stage_m_b", "t_stage_m_c"):
        assert n in names

    with TestClient(app) as c:
        login = c.post("/api/auth/login", json={"username": "t_stage_a", "password": PW}).json()
        assert login["can_view_trace"] is True and login["active_course_id"]
        h = {"Authorization": f"Bearer {login['token']}"}
        st = c.get(f"/api/courses/{login['active_course_id']}/state", headers=h).json()
        assert [l["status"] for l in st["levels"]] == ["done", "done", "active"]
        assert st["xp"] == 45
        open_steps = [x for x in st["active_steps"] if not x["answered"]]
        assert len(open_steps) == 1
        assert c.post("/api/auth/login", json={"username": "t_admin", "password": PW}).status_code == 200
        r = c.post("/api/auth/demo", json={"template": "ayse"}).json()
        assert r["label"] == "demo kopyası" and r["display_name"] == "Ayşe" and r["active_course_id"]


def _scene_branch(c, h, course_id, pick_correct):
    from app.models import Step
    st = c.get(f"/api/courses/{course_id}/state", headers=h).json()
    slot = next(x for x in st["active_steps"] if not x["answered"])
    with Session(engine) as s:
        secret = s.get(Step, slot["id"]).secret
    option = secret["correct_option"] if pick_correct else next(
        o for o, t in secret["option_tags"].items() if t == "mutable_default")
    r = c.post(f"/api/steps/{slot['id']}/answer", json={"answer_option": option, "duration_ms": 1000,
                                                         "request_id": f"scene-{slot['id'][:10]}"}, headers=h)
    assert r.status_code == 200, r.text
    c.portal.call(orchestrator.wait_all)
    return c.get(f"/api/courses/{course_id}/state", headers=h).json()


def test_scene_ayse_and_mehmet_split(env, monkeypatch):
    from contracts.schemas import DesignResult

    async def no_llm(spec, state, emit):
        return DesignResult(step=None, attempts=1)
    monkeypatch.setattr(orchestrator, "_design", no_llm)
    seed()
    with TestClient(app) as c:
        a = c.post("/api/auth/demo", json={"template": "ayse"}).json()
        m = c.post("/api/auth/demo", json={"template": "mehmet"}).json()
        sa = _scene_branch(c, {"Authorization": f"Bearer {a['token']}"}, a["active_course_id"], False)
        sm = _scene_branch(c, {"Authorization": f"Bearer {m['token']}"}, m["active_course_id"], True)
    la, lm = sa["levels"][-1], sm["levels"][-1]
    assert la["seq"] == lm["seq"] == 4
    assert la["title"] == "Fonksiyonlar" and lm["title"].startswith("Tahmin")
    assert {la["side"], lm["side"]} == {"left", "right"} and la["side"] == "left"
    # şablon değişmedi
    with Session(engine) as s:
        tpl = s.exec(select(User).where(User.label == "sahne şablonu")).first()
        assert tpl is not None
