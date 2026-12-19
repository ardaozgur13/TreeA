"""API-13, API-14: hata ayrıntısı sızmaz, LLM çağrı sınırı, eşzamanlı üretim sınırı, demo süresi."""
import asyncio
from datetime import timedelta

from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app import orchestrator
from app.db import engine
from app.main import create_app
from app.models import AgentTrace, User
from contracts.schemas import DesignResult


def test_unexpected_error_has_no_detail():
    app = create_app()

    @app.get("/api/boom")
    async def boom():
        raise RuntimeError("gizli-ayrinti /etc/passwd")

    r = TestClient(app, raise_server_exceptions=False).get("/api/boom")
    assert r.status_code == 500
    assert r.json() == {"detail": "Beklenmeyen bir sorun oluştu."}


def test_validation_error_is_short():
    r = TestClient(create_app()).post("/api/auth/login", json={"username": "a", "password": "p" * 500})
    assert r.status_code == 422 and r.json() == {"detail": "Geçersiz istek."}


def test_demo_account_marked_deletable_after_24h():
    with TestClient(create_app()) as c:
        r = c.post("/api/auth/demo", json={"template": "jury"})
    from app.auth import decode_token
    with Session(engine) as s:
        u = s.get(User, decode_token(r.json()["token"]))
        left = orchestrator.as_utc(u.deletable_after) - orchestrator.utcnow()
        assert timedelta(hours=23) < left <= timedelta(hours=24)


def test_llm_call_limit_uses_fallback(monkeypatch):
    calls = []

    async def fake_design(spec, state, emit):
        calls.append(spec)
        return DesignResult(step=None, attempts=1)
    monkeypatch.setattr(orchestrator, "_design", fake_design)
    app = create_app()
    with TestClient(app) as c:
        s = c.post("/api/auth/demo", json={"template": "jury"}).json()
        h = {"Authorization": f"Bearer {s['token']}"}
        from app.auth import decode_token
        uid = decode_token(s["token"])
        with Session(engine) as db:
            u = db.get(User, uid)
            u.llm_calls = orchestrator.LLM_CALL_LIMIT
            db.add(u)
            db.commit()
        st = c.post("/api/courses", json={"topic": "Python", "step_count": 2}, headers=h).json()
        from app.models import PlacementItem
        with Session(engine) as db:
            items = db.exec(select(PlacementItem).where(PlacementItem.course_id == st["course_id"])).all()
        c.post(f"/api/courses/{st['course_id']}/placement",
               json={"answers": [{"id": i.id, "answer_option": None} for i in items]}, headers=h)
        c.portal.call(orchestrator.wait_all)
    assert calls == []
    with Session(engine) as db:
        texts = [t.text for t in db.exec(select(AgentTrace).where(AgentTrace.user_id == uid)).all()]
    assert any("sınırı doldu" in t for t in texts)


def test_at_most_four_parallel_generations(monkeypatch):
    assert orchestrator.MAX_PARALLEL == 4
    running, peak = 0, 0

    async def job():
        nonlocal running, peak
        async with orchestrator._slots:
            running += 1
            peak = max(peak, running)
            await asyncio.sleep(0.01)
            running -= 1

    async def main():
        monkeypatch.setattr(orchestrator, "_slots", asyncio.Semaphore(orchestrator.MAX_PARALLEL))
        await asyncio.gather(*[job() for _ in range(10)])
    asyncio.run(main())
    assert peak == 4


def test_llm_calls_counted_attempts_plus_one(monkeypatch):
    async def fake_design(spec, state, emit):
        return DesignResult(step=None, attempts=2)
    monkeypatch.setattr(orchestrator, "_design", fake_design)
    with TestClient(create_app()) as c:
        s = c.post("/api/auth/demo", json={"template": "jury"}).json()
        h = {"Authorization": f"Bearer {s['token']}"}
        st = c.post("/api/courses", json={"topic": "Python", "step_count": 2}, headers=h).json()
        from app.models import PlacementItem
        with Session(engine) as db:
            items = db.exec(select(PlacementItem).where(PlacementItem.course_id == st["course_id"])).all()
        c.post(f"/api/courses/{st['course_id']}/placement",
               json={"answers": [{"id": i.id, "answer_option": None} for i in items]}, headers=h)
        c.portal.call(orchestrator.wait_all)
        from app.auth import decode_token
        with Session(engine) as db:
            assert db.get(User, decode_token(s["token"])).llm_calls == 2 * (2 + 1)


def test_free_topic_llm_error_is_503(monkeypatch):
    from app import llm
    from app.agents import curriculum as cur

    async def broken(topic):
        raise llm.LLMError("model yanıt vermedi: gizli-ayrinti")
    monkeypatch.setattr(cur, "curriculum", broken)
    with TestClient(create_app()) as c:
        s = c.post("/api/auth/demo", json={"template": "jury"}).json()
        r = c.post("/api/courses", json={"topic": "Gitar akorları"},
                   headers={"Authorization": f"Bearer {s['token']}"})
    assert r.status_code == 503 and "gizli" not in r.text


def test_free_topic_uses_llm_budget_but_ready_map_does_not(monkeypatch):
    from app.agents import curriculum as cur
    calls = []

    async def fake(topic):
        calls.append(topic)
        return cur.PYTHON_ML_GRAPH
    monkeypatch.setattr(cur, "curriculum", fake)
    with TestClient(create_app()) as c:
        s = c.post("/api/auth/demo", json={"template": "jury"}).json()
        h = {"Authorization": f"Bearer {s['token']}"}
        from app.auth import decode_token
        uid = decode_token(s["token"])
        assert c.post("/api/courses", json={"topic": "Gitar akorları"}, headers=h).status_code == 200
        with Session(engine) as db:
            u = db.get(User, uid)
            assert u.llm_calls == 1
            u.llm_calls = orchestrator.LLM_CALL_LIMIT
            db.add(u)
            db.commit()
        assert c.post("/api/courses", json={"topic": "Gitar akorları"}, headers=h).status_code == 429
        assert c.post("/api/courses", json={"topic": "Python"}, headers=h).status_code == 200
    assert calls == ["Gitar akorları", "Python"]


def test_expired_step_does_not_call_the_model(monkeypatch):
    from datetime import timedelta
    calls = []

    async def fake_design(spec, state, emit):
        calls.append(spec.idx)
        return DesignResult(step=None, attempts=1)
    monkeypatch.setattr(orchestrator, "_design", fake_design)
    monkeypatch.setattr(orchestrator, "STALE_AFTER", timedelta(0))
    with TestClient(create_app()) as c:
        s = c.post("/api/auth/demo", json={"template": "jury"}).json()
        h = {"Authorization": f"Bearer {s['token']}"}
        st = c.post("/api/courses", json={"topic": "Python", "step_count": 2}, headers=h).json()
        c.post(f"/api/courses/{st['course_id']}/placement", json={"answers": []}, headers=h)
        c.portal.call(orchestrator.wait_all)
        st = c.get(f"/api/courses/{st['course_id']}/state", headers=h).json()
    assert calls == [] and {x["status"] for x in st["active_steps"]} == {"fallback"}


def test_profile_route_mounted():
    with TestClient(create_app()) as c:
        s = c.post("/api/auth/demo", json={"template": "jury"}).json()
        r = c.get("/api/me/profile", headers={"Authorization": f"Bearer {s['token']}"})
        assert r.status_code == 200 and r.json()["can_view_trace"] is True
        assert c.get("/api/me/profile").status_code == 401
