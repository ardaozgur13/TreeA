"""POST /api/auth/login, /api/auth/demo (API-5) ve /api/auth/register (doküman bölüm 18: kayıt ol).

Demo ve jüri girişleri sunucudaki .env içindeki ortak DEMO_PASSWORD ile açılır. Şifre repoda yazmaz.
"""
import asyncio
import hmac
import os
import re
import secrets
import threading
import time
from collections import deque
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from pydantic import Field
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app.auth import BAD_LOGIN, active_course, can_view_trace, create_token, hash_password, verify_password
from app.db import get_session
from app.models import User, utcnow
from app.seed.clone import TEMPLATE_LABEL, clone_learning
from contracts.schemas import DemoRequest, LoginRequest, Request, SessionResponse

router = APIRouter(prefix="/api/auth")

DEMO_TTL = timedelta(hours=24)

DEMO_NAMES = {"jury": "Jüri", "ayse": "Ayşe", "mehmet": "Mehmet"}
USERNAME_RE = re.compile(r"^[a-z0-9_.-]{3,32}$")
USERNAME_TAKEN = "Bu kullanıcı adı alınmış. Başka bir ad dene."
BAD_USERNAME = "Kullanıcı adı 3-32 karakter olmalı: küçük harf, rakam, nokta, tire ya da alt çizgi."
BAD_DISPLAY = "Ad 2-24 karakter olmalı."
WEAK_PASSWORD = "Şifre en az 8 karakter olmalı."
TOO_MANY = "Şu an çok fazla yeni hesap açılıyor. Birkaç dakika sonra yeniden dene."
REGISTER_WINDOW = 600  # saniye
REGISTER_LIMIT = 30    # pencere başına toplam yeni hesap: herkese açık sitede LLM bütçesini korur
_register_times: deque[float] = deque()
_register_lock = threading.Lock()


class RegisterRequest(Request):
    """Kayıt isteği. contracts/ dondurulduğu için burada tanımlı; istemci dışı alan 422 döner."""
    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=72)  # bcrypt sınırı 72 bayt
    display_name: str = Field(min_length=1, max_length=40)


class DemoLoginRequest(DemoRequest):
    """Demo isteği ve ortak demo şifresi. contracts/ dondurulduğu için alan burada eklenir."""
    password: str | None = Field(default=None, max_length=128)


BAD_DEMO_PASSWORD = "Şifre doğru değil. Yeniden dene."
DEMO_CLOSED = "Demo girişi şu an kapalı."
DEMO_FAIL_DELAY = 1.0  # yanlış şifrede bekleme: deneme yanılmayı yavaşlatır


def demo_password_ok(given: str | None) -> bool | None:
    """True: girilebilir, False: şifre yanlış, None: canlıda şifre tanımlı değil (demo kapalı)."""
    expected = os.environ.get("DEMO_PASSWORD", "")
    if not expected:
        return True if os.environ.get("TREEWAY_ENV", "prod") in ("dev", "test") else None
    return hmac.compare_digest((given or "").encode(), expected.encode())


TEMPLATE_MISSING = "Demo hesabı şu an hazır değil: sahne şablonu bulunamadı. Sunucuda seed komutu çalıştırılmalı."


def session_response(session: Session, user: User) -> SessionResponse:
    course = active_course(session, user)
    return SessionResponse(token=create_token(user.id), display_name=user.display_name, label=user.label,
                           active_course_id=course.id if course else None, can_view_trace=can_view_trace(user))


def find_template(session: Session) -> User | None:
    return session.exec(select(User).where(User.role == "stage", User.label == TEMPLATE_LABEL)
                        .order_by(User.created_at.desc())).first()


def _login(session: Session, body: LoginRequest) -> SessionResponse:
    user = session.exec(select(User).where(User.username == body.username)).first()
    ok = verify_password(body.password, user.password_hash if user else None)
    if not ok or user is None or user.label == TEMPLATE_LABEL:
        raise HTTPException(status_code=401, detail=BAD_LOGIN)
    return session_response(session, user)


def _demo(session: Session, body: DemoRequest) -> SessionResponse:
    template = None
    if body.template != "jury":
        template = find_template(session)
        if template is None:
            raise HTTPException(status_code=404, detail=TEMPLATE_MISSING)
    user = User(
        username=f"{body.template}_{secrets.token_hex(4)}",
        password_hash=hash_password(secrets.token_urlsafe(24)),  # demo hesabına şifreyle girilmez
        display_name=DEMO_NAMES[body.template],
        avatar="star" if body.template == "jury" else "sprout",
        role="jury" if body.template == "jury" else "demo_copy",
        label=None if body.template == "jury" else "demo kopyası",
        deletable_after=utcnow() + DEMO_TTL,
    )
    session.add(user)
    session.flush()
    if template is not None:
        clone_learning(session, template, user)
    session.commit()
    return session_response(session, user)


def _take_register_slot() -> bool:
    now = time.monotonic()
    with _register_lock:
        while _register_times and now - _register_times[0] > REGISTER_WINDOW:
            _register_times.popleft()
        if len(_register_times) >= REGISTER_LIMIT:
            return False
        _register_times.append(now)
        return True


def _register(session: Session, body: RegisterRequest) -> SessionResponse:
    username = body.username.strip().lower()
    display = " ".join(body.display_name.split())
    if not USERNAME_RE.fullmatch(username):
        raise HTTPException(status_code=422, detail=BAD_USERNAME)
    if not 2 <= len(display) <= 24 or any(ch in display for ch in "<>") or not display.isprintable():
        raise HTTPException(status_code=422, detail=BAD_DISPLAY)
    if len(body.password) < 8:
        raise HTTPException(status_code=422, detail=WEAK_PASSWORD)
    if session.exec(select(User).where(User.username == username)).first():
        raise HTTPException(status_code=409, detail=USERNAME_TAKEN)
    if not _take_register_slot():
        raise HTTPException(status_code=429, detail=TOO_MANY)
    user = User(username=username, password_hash=hash_password(body.password), display_name=display,
                avatar="sprout", role="student")
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status_code=409, detail=USERNAME_TAKEN)
    return session_response(session, user)


@router.post("/register", response_model=SessionResponse, status_code=201)
async def register(body: RegisterRequest, session: Session = Depends(get_session)):
    return await run_in_threadpool(_register, session, body)


@router.post("/login", response_model=SessionResponse)
async def login(body: LoginRequest, session: Session = Depends(get_session)):
    return await run_in_threadpool(_login, session, body)


@router.post("/demo", response_model=SessionResponse)
async def demo(body: DemoLoginRequest, session: Session = Depends(get_session)):
    ok = demo_password_ok(body.password)
    if ok is None:
        raise HTTPException(status_code=503, detail=DEMO_CLOSED)
    if not ok:
        await asyncio.sleep(DEMO_FAIL_DELAY)
        raise HTTPException(status_code=401, detail=BAD_DEMO_PASSWORD)
    return await run_in_threadpool(_demo, session, DemoRequest(template=body.template))
