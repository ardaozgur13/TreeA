"""POST /api/auth/login ve /api/auth/demo (API-5)."""
import secrets
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from sqlmodel import Session, select

from app.auth import BAD_LOGIN, active_course, can_view_trace, create_token, hash_password, verify_password
from app.db import get_session
from app.models import User, utcnow
from app.seed.clone import clone_learning
from contracts.schemas import DemoRequest, LoginRequest, SessionResponse

router = APIRouter(prefix="/api/auth")

DEMO_TTL = timedelta(hours=24)
TEMPLATE_LABEL = "sahne şablonu"
DEMO_NAMES = {"jury": "Jüri", "ayse": "Ayşe", "mehmet": "Mehmet"}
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


@router.post("/login", response_model=SessionResponse)
async def login(body: LoginRequest, session: Session = Depends(get_session)):
    return await run_in_threadpool(_login, session, body)


@router.post("/demo", response_model=SessionResponse)
async def demo(body: DemoRequest, session: Session = Depends(get_session)):
    return await run_in_threadpool(_demo, session, body)
