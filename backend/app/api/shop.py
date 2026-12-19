"""Token mağazası: rozet ödülleri, ön ad ve simge satın alma, kuşanma; level uzunluğu ayarı.

Token üç yoldan gelir: her doğru cevap, hatasız biten level ve kazanılan rozet. Yanlış cevap token düşürmez.
Bakiye saklanmaz, her seferinde hesaplanır: kazanılan - satın alımların fiyatı. contracts/ dondurulduğu için şemalar burada.
"""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app import orchestrator
from app.auth import active_course, current_user, load_history
from app.db import get_session
from app.models import Attempt, Course, Level, Purchase, Step, User
from contracts.schemas import Request

router = APIRouter(prefix="/api")

BADGE_REWARDS: dict[str, int] = {
    "ilk_filiz": 5, "ilk_yaprak": 5, "merakli": 5,
    "dort_adim": 10, "yeniden_filiz": 10, "kasif": 10,
    "kok_saldim": 15, "yeni_ufuk": 15,
    "dal_verdim": 20, "kis_agaci": 20,
    "on_yaprak": 25, "ulu_cinar": 50,
}
DEFAULT_REWARD = 10
CORRECT_REWARD = 2   # her doğru cevap
PERFECT_BONUS = 5    # bütün soruları doğru biten level

# Ön adlar: (anahtar, görünen ad, fiyat)
TITLES: list[tuple[str, str, int]] = [
    ("junior", "Junior", 10), ("kasif", "Kâşif", 15), ("robot", "Robot", 20),
    ("senior", "Senior", 25), ("usta", "Usta", 30), ("ninja", "Ninja", 35),
    ("profesor", "Profesör", 45), ("hacker", "Hacker", 50),
    ("buyucu", "Kod Büyücüsü", 60), ("efsane", "Efsane", 100),
]
FREE_AVATARS = ["sprout", "tree-pine", "leaf"]
AVATAR_PRICES: list[tuple[str, int]] = [
    ("star", 10), ("snowflake", 10), ("bird", 10), ("cat", 15), ("dog", 15), ("rabbit", 15),
    ("ghost", 20), ("rocket", 25), ("bot", 25), ("flame", 30), ("gem", 35), ("crown", 50),
]
_TITLE = {k: (name, price) for k, name, price in TITLES}
_AVATAR = dict(AVATAR_PRICES)

NOT_ENOUGH = "Yeterli tokenın yok. Rozet kazandıkça token gelir."
NOT_OWNED = "Önce bunu almalısın."
UNKNOWN = "Böyle bir ürün yok."
NO_COURSE = "Önce bir konu seç."


class ShopItem(BaseModel):
    kind: Literal["title", "avatar"]
    key: str
    name: str | None = None  # yalnız ön adlarda; simge adları arayüz metninde
    price: int
    owned: bool
    equipped: bool


class ShopResponse(BaseModel):
    tokens: int
    earned: int
    from_answers: int = 0  # doğru cevaplar ve hatasız level'lardan
    from_badges: int = 0
    correct_reward: int = CORRECT_REWARD
    perfect_bonus: int = PERFECT_BONUS
    spent: int
    title: str | None = None  # kuşanılan ön adın görünen adı
    avatar: str
    step_count: int | None = None
    badge_rewards: dict[str, int]
    items: list[ShopItem]


class BuyRequest(Request):
    kind: Literal["title", "avatar"]
    key: str = Field(min_length=1, max_length=20)


class EquipRequest(Request):
    kind: Literal["title", "avatar"]
    key: str | None = Field(default=None, max_length=20)  # ön adda None: ön adı kaldır


class StepCountRequest(Request):
    step_count: Literal[2, 3, 4]


def reward(key: str) -> int:
    return BADGE_REWARDS.get(key, DEFAULT_REWARD)


def _from_badges(session: Session, user: User) -> int:
    return sum(reward(b.key) for b in orchestrator.badge_list(load_history(session, user)) if b.earned)


def _from_answers(session: Session, user: User) -> int:
    correct = session.exec(select(func.count()).select_from(Attempt)
                           .where(Attempt.user_id == user.id, Attempt.correct == True)).one()  # noqa: E712
    # Hatasız level: bitmiş ve her adımı doğru cevaplanmış level.
    done = session.exec(select(Level.id).join(Course, Course.id == Level.course_id)
                        .where(Course.user_id == user.id, Level.status == "done")).all()
    perfect = 0
    for level_id in done:
        steps = session.exec(select(Step.id).where(Step.level_id == level_id)).all()
        right = session.exec(select(func.count()).select_from(Attempt).where(
            Attempt.user_id == user.id, Attempt.correct == True, Attempt.step_id.in_(steps))).one()  # noqa: E712
        perfect += bool(steps) and right >= len(steps)
    return correct * CORRECT_REWARD + perfect * PERFECT_BONUS


def _earned(session: Session, user: User) -> int:
    return _from_badges(session, user) + _from_answers(session, user)


def _spent(session: Session, user: User) -> int:
    return session.exec(select(func.coalesce(func.sum(Purchase.price), 0)).where(Purchase.user_id == user.id)).one()


def _owned(session: Session, user: User) -> set[tuple[str, str]]:
    rows = session.exec(select(Purchase.kind, Purchase.key).where(Purchase.user_id == user.id)).all()
    return {(k, key) for k, key in rows} | {("avatar", a) for a in FREE_AVATARS} | {("avatar", user.avatar)}


def title_name(user: User) -> str | None:
    return _TITLE[user.title][0] if user.title in _TITLE else None


def shop_response(session: Session, user: User) -> ShopResponse:
    badges, answers = _from_badges(session, user), _from_answers(session, user)
    earned, spent, owned = badges + answers, _spent(session, user), _owned(session, user)
    course = active_course(session, user)
    items = [ShopItem(kind="avatar", key=a, price=0, owned=True, equipped=user.avatar == a) for a in FREE_AVATARS]
    items += [ShopItem(kind="avatar", key=a, price=p, owned=("avatar", a) in owned, equipped=user.avatar == a)
              for a, p in AVATAR_PRICES]
    items += [ShopItem(kind="title", key=k, name=n, price=p, owned=("title", k) in owned, equipped=user.title == k)
              for k, n, p in TITLES]
    return ShopResponse(tokens=max(0, earned - spent), earned=earned, spent=spent, from_answers=answers,
                        from_badges=badges, title=title_name(user),
                        avatar=user.avatar, step_count=course.step_count if course else None,
                        badge_rewards={**BADGE_REWARDS}, items=items)


def _price(kind: str, key: str) -> int:
    if kind == "title" and key in _TITLE:
        return _TITLE[key][1]
    if kind == "avatar" and key in _AVATAR:
        return _AVATAR[key]
    raise HTTPException(status_code=404, detail=UNKNOWN)


@router.get("/shop", response_model=ShopResponse)
def get_shop(user: User = Depends(current_user), session: Session = Depends(get_session)):
    return shop_response(session, user)


@router.post("/shop/buy", response_model=ShopResponse)
def buy(body: BuyRequest, user: User = Depends(current_user), session: Session = Depends(get_session)):
    price = _price(body.kind, body.key)
    if (body.kind, body.key) in _owned(session, user):
        return shop_response(session, user)
    session.add(Purchase(user_id=user.id, kind=body.kind, key=body.key, price=price))
    try:
        session.flush()  # yazma kilidi burada alınır; aşağıdaki bakiye aynı anda gelen alımları da görür
    except IntegrityError:
        session.rollback()
        return shop_response(session, user)
    if _earned(session, user) - _spent(session, user) < 0:
        session.rollback()
        raise HTTPException(status_code=409, detail=NOT_ENOUGH)
    if body.kind == "title":
        user.title = body.key
    else:
        user.avatar = body.key
    session.add(user)
    session.commit()
    return shop_response(session, user)


@router.post("/shop/equip", response_model=ShopResponse)
def equip(body: EquipRequest, user: User = Depends(current_user), session: Session = Depends(get_session)):
    if body.kind == "title" and body.key is None:
        user.title = None
    else:
        if body.key is None:
            raise HTTPException(status_code=422, detail=UNKNOWN)
        if body.kind == "avatar" and body.key not in FREE_AVATARS:
            _price("avatar", body.key)
        elif body.kind == "title":
            _price("title", body.key)
        if (body.kind, body.key) not in _owned(session, user):
            raise HTTPException(status_code=409, detail=NOT_OWNED)
        if body.kind == "title":
            user.title = body.key
        else:
            user.avatar = body.key
    session.add(user)
    session.commit()
    return shop_response(session, user)


@router.post("/settings/step-count", response_model=ShopResponse)
def set_step_count(body: StepCountRequest, user: User = Depends(current_user),
                   session: Session = Depends(get_session)):
    """Level uzunluğu: açık level'a dokunmaz, sıradaki level'dan itibaren geçerli olur."""
    course = active_course(session, user)
    if course is None:
        raise HTTPException(status_code=409, detail=NO_COURSE)
    course.step_count = body.step_count
    session.add(course)
    session.commit()
    return shop_response(session, user)
