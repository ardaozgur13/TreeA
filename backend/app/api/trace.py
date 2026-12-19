"""GET /api/trace (API-10, API-15). Yalnız TRACE_ROLES; başkasının izi yalnız admin.

Cevaplanmamış adımın hassas izi her rolde gizlidir: payload=None, hidden=True.
"""
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from sqlmodel import Session, select

from app.auth import can_view_trace, current_user
from app.db import get_session
from app.models import AgentTrace, Attempt, Level, User
from contracts.schemas import TraceItem

router = APIRouter()

FORBIDDEN = "Bu bölüm yalnızca jüri ve ekip içindir."
HIDDEN_TEXT = "Soru cevaplanınca görünür."


def _trace(session: Session, user: User, since: int, user_id: Optional[str]) -> list[TraceItem]:
    if not can_view_trace(user):
        raise HTTPException(status_code=403, detail=FORBIDDEN)
    target = user
    if user_id is not None and user_id != user.id:
        if user.role != "admin":
            raise HTTPException(status_code=403, detail=FORBIDDEN)
        target = session.get(User, user_id)
        if target is None:
            raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı.")
    rows = session.exec(select(AgentTrace).where(AgentTrace.user_id == target.id, AgentTrace.id > since)
                        .order_by(AgentTrace.id).limit(500)).all()
    answered = set(session.exec(select(Attempt.step_id).where(Attempt.user_id == target.id)).all())
    seqs = {lv.id: lv.seq for lv in session.exec(select(Level).where(
        Level.id.in_({r.level_id for r in rows if r.level_id}))).all()}
    items = []
    for r in rows:
        hidden = r.sensitive and (r.step_id is None or r.step_id not in answered)
        items.append(TraceItem(id=r.id, level_seq=seqs.get(r.level_id), kind=r.kind,
                               text=HIDDEN_TEXT if hidden else r.text,
                               payload=None if hidden else (r.payload or {}), hidden=hidden,
                               created_at=r.created_at))
    return items


@router.get("/api/trace", response_model=list[TraceItem])
async def trace(since: int = Query(default=0, ge=0), user_id: Optional[str] = Query(default=None, max_length=64),
                user: User = Depends(current_user), session: Session = Depends(get_session)):
    return await run_in_threadpool(_trace, session, user, since, user_id)
