"""Token mağazası: bakiye rozetlerden gelir, alım bakiyeyi düşürür, yetmeyen alım reddedilir."""
import threading

from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlmodel import Session, select

from app import orchestrator
from app.api import shop
from app.db import engine, init_db
from app.main import create_app
from app.models import Purchase, User
from contracts.schemas import Badge
from tests.test_api_flow import client  # noqa: F401  fixture


def _badges(*earned):
    return lambda history: [Badge(key=k, name=k, condition="", earned=k in earned, progress=0, target=1)
                            for k in shop.BADGE_REWARDS]


def _student(c):
    r = c.post("/api/auth/register", json={"username": f"shop_{id(c) % 100000}", "password": "uzun-sifre-1",
                                            "display_name": "Alıcı"})
    return {"Authorization": f"Bearer {r.json()['token']}"}


def test_balance_buy_equip_and_reject(monkeypatch):
    monkeypatch.setattr(orchestrator, "badge_list", _badges("ilk_filiz", "kok_saldim"))  # 5 + 15
    with TestClient(create_app()) as c:
        h = _student(c)
        s = c.get("/api/shop", headers=h).json()
        assert s["tokens"] == 20 and s["spent"] == 0 and s["title"] is None
        free = [i["key"] for i in s["items"] if i["kind"] == "avatar" and i["owned"]]
        assert set(shop.FREE_AVATARS) <= set(free) and len(free) == 3
        assert sum(1 for i in s["items"] if i["kind"] == "avatar" and i["price"] > 0) == 12
        assert sum(1 for i in s["items"] if i["kind"] == "title") == 10

        s = c.post("/api/shop/buy", json={"kind": "title", "key": "robot"}, headers=h).json()
        assert s["tokens"] == 0 and s["title"] == "Robot"
        r = c.post("/api/shop/buy", json={"kind": "avatar", "key": "star"}, headers=h)
        assert r.status_code == 409
        assert c.get("/api/shop", headers=h).json()["tokens"] == 0  # reddedilen alım bakiyeyi düşürmez
        assert c.post("/api/shop/equip", json={"kind": "avatar", "key": "crown"}, headers=h).status_code == 409
        assert c.post("/api/shop/equip", json={"kind": "avatar", "key": "leaf"}, headers=h).json()["avatar"] == "leaf"
        assert c.post("/api/shop/equip", json={"kind": "title", "key": None}, headers=h).json()["title"] is None
        assert c.post("/api/shop/buy", json={"kind": "title", "key": "yok"}, headers=h).status_code == 404
        assert c.post("/api/shop/buy", json={"kind": "title", "key": "robot", "price": 0}, headers=h).status_code == 422
        assert c.get("/api/shop").status_code == 401


def test_parallel_buys_never_overspend(monkeypatch):
    monkeypatch.setattr(orchestrator, "badge_list", _badges("kok_saldim"))  # 15 token
    with TestClient(create_app()) as c:
        h = _student(c)
        codes = []

        def go(key):
            codes.append(c.post("/api/shop/buy", json={"kind": "avatar", "key": key}, headers=h).status_code)
        ts = [threading.Thread(target=go, args=(k,)) for k in ("cat", "dog", "rabbit", "star", "bird")]
        [t.start() for t in ts]
        [t.join() for t in ts]
        s = c.get("/api/shop", headers=h).json()
        assert s["spent"] <= 15 and s["tokens"] >= 0
        assert codes.count(200) == s["spent"] // 10 or codes.count(200) * 10 <= 15


def test_step_count_setting():
    with TestClient(create_app()) as c:
        h = _student(c)
        assert c.post("/api/settings/step-count", json={"step_count": 3}, headers=h).status_code == 409
        c.post("/api/courses", json={"topic": "Python", "step_count": 2}, headers=h)
        assert c.post("/api/settings/step-count", json={"step_count": 4}, headers=h).json()["step_count"] == 4
        assert c.post("/api/settings/step-count", json={"step_count": 7}, headers=h).status_code == 422


def test_title_column_added_to_old_database():
    with engine.begin() as conn:
        conn.execute(text("CREATE TABLE IF NOT EXISTS old_probe (x INTEGER)"))
    init_db()  # ikinci çağrı da sorunsuz
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(users)"))}
    assert "title" in cols



def test_correct_answers_and_perfect_level_earn_tokens(client, monkeypatch):
    """İki soruluk level: hepsi doğru = 2x2 + 5 bonus = 9; ikinci level hepsi yanlış = 0. Yanlış token düşürmez."""
    from tests.test_api_flow import auth, demo, do_placement, play_level, start_course
    monkeypatch.setattr(orchestrator, "badge_list", _badges())  # rozet ödülünü ayır
    h = auth(demo(client).json()["token"])
    st = start_course(client, h)
    do_placement(client, h, st)
    play_level(client, h, st["course_id"], correct=True, tag="a")
    s = client.get("/api/shop", headers=h).json()
    assert s["from_answers"] == 2 * shop.CORRECT_REWARD + shop.PERFECT_BONUS and s["tokens"] == 9
    play_level(client, h, st["course_id"], correct=False, tag="b")
    s = client.get("/api/shop", headers=h).json()
    assert s["from_answers"] == 9 and s["from_badges"] == 0
