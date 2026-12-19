"""Kimlik: bcrypt, JWT (HS256, 12 saat), current_user ve load_history.

Token yalnız Authorization: Bearer başlığından okunur; adrese ve loga yazılmaz.
"""
import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, Header, HTTPException
from sqlmodel import Session, select

from app.db import get_session
from app.models import Attempt, ConceptRow, Course, Level, MasteryRow, Step, User
from contracts.schemas import TRACE_ROLES, AttemptView, History

ALGORITHM = "HS256"
TOKEN_HOURS = 12
UNAUTHORIZED = "Oturumun bitti. Lütfen yeniden giriş yap."
BAD_LOGIN = "Kullanıcı adı ya da şifre yanlış."

# Kullanıcı yoksa da bcrypt çalışsın: yanlış ad ve yanlış şifre aynı sürede, aynı mesajla döner.
_DUMMY_HASH = bcrypt.hashpw(b"treeway-dummy-password", bcrypt.gensalt()).decode()


def _secret() -> str:
    secret = os.environ.get("JWT_SECRET", "")
    if len(secret) < 32:
        raise RuntimeError("JWT_SECRET eksik ya da kısa.")
    return secret


def _pw_bytes(password: str) -> bytes:
    return password.encode("utf-8")[:72]  # bcrypt sınırı 72 bayt


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_pw_bytes(password), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str | None) -> bool:
    try:
        ok = bcrypt.checkpw(_pw_bytes(password), (password_hash or _DUMMY_HASH).encode())
    except ValueError:
        return False
    return ok and password_hash is not None


def create_token(user_id: str, now: datetime | None = None) -> str:
    now = now or datetime.now(timezone.utc)
    payload = {"sub": user_id, "iat": now, "exp": now + timedelta(hours=TOKEN_HOURS)}
    return jwt.encode(payload, _secret(), algorithm=ALGORITHM)


def decode_token(token: str) -> str | None:
    """Geçerliyse kullanıcı kimliği, değilse None. Algoritma sabit: alg=none ve başkası reddedilir."""
    try:
        data = jwt.decode(token, _secret(), algorithms=[ALGORITHM], options={"require": ["exp", "sub"]})
    except jwt.PyJWTError:
        return None
    sub = data.get("sub")
    return sub if isinstance(sub, str) else None


def can_view_trace(user: User) -> bool:
    return user.role in TRACE_ROLES


def current_user(
    authorization: str | None = Header(default=None),
    session: Session = Depends(get_session),
) -> User:
    """FastAPI bağımlılığı. Oturum yoksa 401."""
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail=UNAUTHORIZED)
    user_id = decode_token(authorization[len("Bearer "):].strip())
    user = session.get(User, user_id) if user_id else None
    if user is None:
        raise HTTPException(status_code=401, detail=UNAUTHORIZED)
    return user


def active_course(session: Session, user: User) -> Course | None:
    return session.exec(
        select(Course).where(Course.user_id == user.id).order_by(Course.created_at.desc())
    ).first()


def load_history(session: Session, user: User) -> History:
    """stats.py'nin tek girdisi. Yerleştirme cevapları attempts'ta değildir, sayılmaz."""
    rows = session.exec(
        select(Attempt).where(Attempt.user_id == user.id).order_by(Attempt.created_at, Attempt.id)
    ).all()
    attempts = [
        AttemptView(concept=a.concept_key, correct=a.correct, hint_used=a.hint_used, xp=a.xp,
                    duration_ms=a.duration_ms, created_at=a.created_at)
        for a in rows
    ]
    finished = session.exec(
        select(Level.finished_at)
        .join(Course, Course.id == Level.course_id)
        .where(Course.user_id == user.id, Level.status == "done", Level.finished_at.is_not(None))
        .order_by(Level.finished_at)
    ).all()
    seen = total = 0
    course = active_course(session, user)
    if course is not None:
        total = len(session.exec(select(ConceptRow.id).where(ConceptRow.course_id == course.id)).all())
        seen = len(session.exec(
            select(MasteryRow.concept_key).where(
                MasteryRow.course_id == course.id, MasteryRow.status.in_(["learning", "review"]))
        ).all())
    return History(attempts=attempts, level_finished_at=list(finished),
                   concepts_seen=seen, concepts_total=total)


def owned_course(session: Session, user: User, course_id: str) -> Course:
    """Kayıt sahibi denetimi: başkasınınki ya da olmayan 404."""
    course = session.get(Course, course_id)
    if course is None or course.user_id != user.id:
        raise HTTPException(status_code=404, detail="Kurs bulunamadı.")
    return course


def owned_step(session: Session, user: User, step_id: str) -> tuple[Step, Level, Course]:
    step = session.get(Step, step_id)
    level = session.get(Level, step.level_id) if step else None
    course = session.get(Course, level.course_id) if level else None
    if course is None or course.user_id != user.id:
        raise HTTPException(status_code=404, detail="Soru bulunamadı.")
    return step, level, course
