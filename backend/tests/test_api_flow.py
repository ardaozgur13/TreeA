"""API-5..API-11 uçtan uca: giriş, kurs, yerleştirme, level, cevap, iz, kopya, gizli alanlar.

LLM ve Verifier testte yoktur: Designer'ın yerine hemen "geçemedim" diyen sahte konur,
adımlar Öztürk-Claude'un gerçek yedek sorularıyla dolar. Sahte yalnız bu dosyada.
"""
import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session, select

from app import orchestrator
from app.auth import create_token, hash_password
from app.db import engine, init_db
from app.main import app
from app.models import Attempt, PlacementItem, Step, User
from contracts.schemas import DesignResult

HIDDEN_KEYS = {"role", "option_tags", "misconception", "misconception_tag", "score", "before", "after"}
TOPIC = "Python ile makine öğrenmesi"


@pytest.fixture()
def client(monkeypatch):
    async def no_llm(spec, state, emit):
        return DesignResult(step=None, attempts=1)
    monkeypatch.setattr(orchestrator, "_design", no_llm)
    init_db()
    with TestClient(app) as c:
        yield c


def settle(c):
    c.portal.call(orchestrator.wait_all)


def keys(obj, path=""):
    if isinstance(obj, dict):
        for k, v in obj.items():
            yield k, path
            yield from keys(v, f"{path}.{k}")
    elif isinstance(obj, list):
        for v in obj:
            yield from keys(v, path)


def assert_clean(body, allow_correct=False):
    for k, where in keys(body):
        assert k not in HIDDEN_KEYS, f"{k} @ {where}"
        if not allow_correct:
            assert k != "correct_option", where


def demo(c, template="jury"):
    r = c.post("/api/auth/demo", json={"template": template})
    return r


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def correct_option(step_or_item_id, item=False):
    with Session(engine) as s:
        row = s.get(PlacementItem if item else Step, step_or_item_id)
        secret = row.secret
    return secret["correct_option"], secret["option_tags"]


def wrong_option(rid, item=False):
    ok, tags = correct_option(rid, item)
    return next(o for o in tags if o != ok)


def start_course(c, h):
    r = c.post("/api/courses", json={"topic": TOPIC, "step_count": 2}, headers=h)
    assert r.status_code == 200, r.text
    st = r.json()
    assert st["status"] == "placement" and len(st["placement"]) == 4
    assert all(q["note"] == "AI ile önceden üretildi" for q in st["placement"])
    assert_clean(st)
    return st


def do_placement(c, h, st, right=("operators", "loops")):
    with Session(engine) as s:
        concept = {p.id: p.concept_key for p in s.exec(select(PlacementItem)).all()}
    answers = []
    for q in st["placement"]:
        opt = correct_option(q["id"], item=True)[0] if concept[q["id"]] in right else wrong_option(q["id"], item=True)
        answers.append({"id": q["id"], "answer_option": opt})
    r = c.post(f"/api/courses/{st['course_id']}/placement", json={"answers": answers}, headers=h)
    assert r.status_code == 200, r.text
    settle(c)
    return r.json()


def state(c, h, cid):
    r = c.get(f"/api/courses/{cid}/state", headers=h)
    assert r.status_code == 200, r.text
    assert_clean(r.json())
    return r.json()


def answer(c, h, step_id, option, rid):
    return c.post(f"/api/steps/{step_id}/answer", json={"answer_option": option, "duration_ms": 1200,
                                                         "request_id": rid}, headers=h)


def play_level(c, h, cid, correct=True, tag="x"):
    st = state(c, h, cid)
    last = None
    for i, slot in enumerate(st["active_steps"]):
        assert slot["status"] in ("ready", "fallback") and slot["step"] is not None
        opt = correct_option(slot["id"])[0] if correct else wrong_option(slot["id"])
        r = answer(c, h, slot["id"], opt, f"{tag}-req-{slot['id'][:8]}")
        assert r.status_code == 200, r.text
        assert_clean(r.json(), allow_correct=True)
        last = r.json()
    settle(c)
    return last


def test_jury_end_to_end_two_levels(client):
    c = client
    s = demo(c).json()
    assert s["can_view_trace"] is True and s["active_course_id"] is None
    assert_clean(s)
    h = auth(s["token"])
    st = start_course(c, h)
    st = do_placement(c, h, st)
    leaves = {x["key"]: x["leaf_level"] for x in st["concepts"]}
    assert leaves["operators"] == leaves["conditions"] == leaves["loops"] == 2
    assert leaves["functions"] == 0
    st = state(c, h, st["course_id"])
    assert [l["status"] for l in st["levels"]] == ["active"]
    assert st["levels"][0]["title"] == "Listeler" and st["levels"][0]["side"] == "left"

    end = play_level(c, h, st["course_id"], tag="l1")
    assert end["level_complete"] is True and end["summary"]["xp_earned"] == 20
    names = [x["concept_name"] for x in end["summary"]["concept_changes"]]
    assert names == ["Listeler", "İşlemler"]
    assert end["summary"]["concept_changes"][0]["leaf_before"] == 0
    play_level(c, h, st["course_id"], tag="l2")
    st = state(c, h, st["course_id"])
    assert [l["status"] for l in st["levels"]] == ["done", "done", "active"]
    assert st["xp"] == 40


def test_same_request_id_and_double_answer(client):
    c = client
    h = auth(demo(c).json()["token"])
    st = do_placement(c, h, start_course(c, h))
    slot = state(c, h, st["course_id"])["active_steps"][0]
    opt = correct_option(slot["id"])[0]
    r1 = answer(c, h, slot["id"], opt, "same-request-1")
    r2 = answer(c, h, slot["id"], opt, "same-request-1")
    assert r1.status_code == r2.status_code == 200 and r1.json() == r2.json()
    r3 = answer(c, h, slot["id"], opt, "other-request-2")
    assert r3.status_code == 409
    with Session(engine) as s:
        assert len(s.exec(select(Attempt).where(Attempt.step_id == slot["id"])).all()) == 1


def test_ownership_404_and_validation(client):
    c = client
    ha = auth(demo(c).json()["token"])
    hb = auth(demo(c).json()["token"])
    st = do_placement(c, ha, start_course(c, ha))
    slot = state(c, ha, st["course_id"])["active_steps"][0]
    assert c.get(f"/api/courses/{st['course_id']}/state", headers=hb).status_code == 404
    assert c.post(f"/api/steps/{slot['id']}/hint", headers=hb).status_code == 404
    assert answer(c, hb, slot["id"], "o1", "ownership-1").status_code == 404
    assert c.get("/api/courses/nope/state", headers=ha).status_code == 404
    assert c.post("/api/courses", json={"topic": TOPIC, "role": "admin"}, headers=ha).status_code == 422
    assert c.post("/api/auth/demo", json={"template": "admin"}).status_code == 422
    assert c.post("/api/courses", json={"topic": TOPIC}).status_code == 401


def test_hint_marks_and_halves_xp(client):
    c = client
    h = auth(demo(c).json()["token"])
    st = do_placement(c, h, start_course(c, h))
    slot = state(c, h, st["course_id"])["active_steps"][0]
    r = c.post(f"/api/steps/{slot['id']}/hint", headers=h)
    assert r.status_code == 200 and r.json()["hint"]
    res = answer(c, h, slot["id"], correct_option(slot["id"])[0], "hint-req-1").json()
    assert res["xp"] == 5


def _make(role):
    with Session(engine) as s:
        u = User(username=f"{role}_{orchestrator.utcnow().timestamp()}", password_hash=hash_password("p" * 20),
                 display_name=role, role=role)
        s.add(u)
        s.commit()
        return u.id


@pytest.mark.parametrize("role,code", [("student", 403), ("jury", 200), ("stage", 200),
                                       ("demo_copy", 200), ("admin", 200)])
def test_trace_roles(client, role, code):
    r = client.get("/api/trace", headers=auth(create_token(_make(role))))
    assert r.status_code == code
    if code == 403:
        assert r.json() == {"detail": "Bu bölüm yalnızca jüri ve ekip içindir."}


def test_trace_user_id_admin_only(client):
    c = client
    other = _make("student")
    assert c.get(f"/api/trace?user_id={other}", headers=auth(create_token(_make("jury")))).status_code == 403
    admin = auth(create_token(_make("admin")))
    assert c.get(f"/api/trace?user_id={other}", headers=admin).status_code == 200
    assert c.get("/api/trace?user_id=yok", headers=admin).status_code == 404


def test_sensitive_trace_hidden_until_answered(client):
    c = client
    h = auth(demo(c).json()["token"])
    st = do_placement(c, h, start_course(c, h))
    slot = state(c, h, st["course_id"])["active_steps"][0]
    with Session(engine) as s:
        orchestrator.add_trace(s, _uid(h, c), None, slot["id"],
                               orchestrator.TraceEvent(kind="run", text="Çıktı: [1, 2]", payload={"out": "[1, 2]"},
                                                       sensitive=True))
        s.commit()
    items = [t for t in c.get("/api/trace", headers=h).json() if t["kind"] == "run"]
    assert items and items[0]["hidden"] is True and items[0]["payload"] is None and "[1, 2]" not in items[0]["text"]
    answer(c, h, slot["id"], correct_option(slot["id"])[0], "trace-req-1")
    items = [t for t in c.get("/api/trace", headers=h).json() if t["kind"] == "run"]
    assert items[0]["hidden"] is False and items[0]["payload"] == {"out": "[1, 2]"}


def _uid(h, c):
    from app.auth import decode_token
    return decode_token(h["Authorization"].split()[1])


def test_late_generation_does_not_overwrite_fallback(client):
    c = client
    h = auth(demo(c).json()["token"])
    st = do_placement(c, h, start_course(c, h))
    slot = state(c, h, st["course_id"])["active_steps"][0]
    with Session(engine) as s:
        step = s.get(Step, slot["id"])
        before = step.public
        step.status = "generating"
        step.generating_since = orchestrator.utcnow() - orchestrator.STALE_AFTER * 2
        s.add(step)
        s.commit()
    st2 = state(c, h, st["course_id"])  # API-9: 60 sn geçti, yedeğe döner
    assert st2["active_steps"][0]["status"] == "fallback"
    from app.fallback import get_fallback
    from contracts.schemas import PlanStep
    with Session(engine) as s:
        spec = PlanStep.model_validate(s.get(Step, slot["id"]).spec)
        level_id = s.get(Step, slot["id"]).level_id
    late = DesignResult(step=get_fallback(spec.model_copy(update={"idx": spec.idx + 1})), context="geç")
    orchestrator._save_result(_uid(h, c), level_id, slot["id"], late, "")
    with Session(engine) as s:
        step = s.get(Step, slot["id"])
        assert step.status == "fallback" and step.context != "geç" and step.public == before


def test_demo_without_template_is_404(client):
    with Session(engine) as s:
        for u in s.exec(select(User).where(User.label == "sahne şablonu")).all():
            u.label = "eski"
            s.add(u)
        s.commit()
    r = demo(client, "ayse")
    assert r.status_code == 404 and "seed" in r.json()["detail"]


def test_clone_copy_matches_original(client):
    from app.seed.clone import clone_learning
    c = client
    src_session = demo(c).json()
    h = auth(src_session["token"])
    st = do_placement(c, h, start_course(c, h))
    play_level(c, h, st["course_id"], tag="clone")
    original = state(c, h, st["course_id"])
    src_id = _uid(h, c)
    with Session(engine) as s:
        dst = User(username=f"copy_{src_id[:6]}", password_hash="x", display_name="Kopya", role="demo_copy")
        s.add(dst)
        s.flush()
        clone_learning(s, s.get(User, src_id), dst)
        s.commit()
        dst_id = dst.id
    hd = auth(create_token(dst_id))
    copy = c.get(f"/api/courses/{_course_of(dst_id)}/state", headers=hd).json()
    for k in ("xp", "concepts", "levels", "status", "topic"):
        assert copy[k] == original[k], k
    assert [x["id"] for x in copy["active_steps"]] != [x["id"] for x in original["active_steps"]]
    assert state(c, h, st["course_id"]) == original  # aslı değişmedi
    t_src = c.get("/api/trace", headers=h).json()
    t_dst = c.get("/api/trace", headers=hd).json()
    assert [t["text"] for t in t_src] == [t["text"] for t in t_dst]


def _course_of(user_id):
    from app.models import Course
    with Session(engine) as s:
        return s.exec(select(Course).where(Course.user_id == user_id)).first().id


def test_login_same_message_for_wrong_name_and_password(client):
    with Session(engine) as s:
        s.add(User(username="login_user_1", password_hash=hash_password("dogru-sifre-123"), display_name="L"))
        s.commit()
    a = client.post("/api/auth/login", json={"username": "login_user_1", "password": "yanlis"})
    b = client.post("/api/auth/login", json={"username": "yok_boyle_biri", "password": "dogru-sifre-123"})
    assert a.status_code == b.status_code == 401 and a.json() == b.json()
    ok = client.post("/api/auth/login", json={"username": "login_user_1", "password": "dogru-sifre-123"})
    assert ok.status_code == 200 and ok.json()["can_view_trace"] is False
    assert_clean(ok.json())


def test_ten_parallel_answers_one_attempt_one_level(client):
    from concurrent.futures import ThreadPoolExecutor
    from app.models import Level
    c = client
    h = auth(demo(c).json()["token"])
    st = do_placement(c, h, start_course(c, h))
    slots = state(c, h, st["course_id"])["active_steps"]
    answer(c, h, slots[0]["id"], correct_option(slots[0]["id"])[0], "par-first-1")
    last = slots[1]["id"]
    opt = correct_option(last)[0]
    with ThreadPoolExecutor(10) as pool:
        codes = list(pool.map(lambda i: answer(c, h, last, opt, f"par-req-{i:04d}").status_code, range(10)))
    settle(c)
    assert codes.count(200) == 1 and set(codes) <= {200, 409}
    with Session(engine) as s:
        assert len(s.exec(select(Attempt).where(Attempt.step_id == last)).all()) == 1
        assert len(s.exec(select(Level).where(Level.course_id == st["course_id"])).all()) == 2
