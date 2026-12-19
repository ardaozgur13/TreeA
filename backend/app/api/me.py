import unicodedata
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BeforeValidator
from sqlmodel import Session, select

from app.auth import active_course, can_view_trace, current_user, load_history
from app.db import get_session
from app.models import ConceptRow, MasteryRow, User
from app.stats import badges, compute_stats
from contracts.catalog import AVATARS
from contracts.schemas import ConceptView, ProfilePatch, ProfileResponse, leaf_level


router = APIRouter(prefix="/api", tags=["me"])


def _concepts(session: Session, course_id: str) -> list[ConceptView]:
    rows = session.exec(
        select(ConceptRow, MasteryRow)
        .outerjoin(MasteryRow, (MasteryRow.course_id == ConceptRow.course_id)
                   & (MasteryRow.concept_key == ConceptRow.key))
        .where(ConceptRow.course_id == course_id)
        .order_by(ConceptRow.order_index)
    )
    result = []
    for concept, mastery in rows:
        status = mastery.status if mastery else "unseen"
        result.append(ConceptView(
            key=concept.key, name=concept.name, prerequisites=concept.prerequisites or [],
            status=status, leaf_level=leaf_level(status, mastery.score if mastery else None),
        ))
    return result


@router.get("/me/profile")
def profile(user: User = Depends(current_user),
            session: Session = Depends(get_session)) -> ProfileResponse:
    course = active_course(session, user)
    history = load_history(session, user)
    return ProfileResponse(
        display_name=user.display_name, avatar=user.avatar,
        goal=course.topic if course else None,
        step_count=course.step_count if course else None,
        concepts=_concepts(session, course.id) if course else [],
        stats=compute_stats(history, datetime.now(timezone.utc)),
        badges=badges(history), can_view_trace=can_view_trace(user),
    )


def _normalize_patch(data: object) -> object:
    # Boşlukları sözleşmedeki uzunluk kontrolünden önce düzenle.
    if not isinstance(data, dict):
        return data
    avatar = data.get("avatar")
    if avatar is not None and avatar not in AVATARS:
        raise HTTPException(422, "Listeden bir simge seç.")
    name = data.get("display_name")
    if name is None:
        return data
    if not isinstance(name, str) or any(
        ch in "<>" or unicodedata.category(ch).startswith("C") for ch in name
    ):
        raise HTTPException(422, "Adında desteklenmeyen karakterler var.")
    name = " ".join(name.split())
    if not 2 <= len(name) <= 24:
        raise HTTPException(422, "Adın 2 ile 24 karakter arasında olmalı.")
    return {**data, "display_name": name}


@router.patch("/me")
def update_profile(
    patch: Annotated[ProfilePatch, BeforeValidator(_normalize_patch)],
    user: User = Depends(current_user),
    session: Session = Depends(get_session),
) -> ProfileResponse:
    if patch.display_name is not None:
        user.display_name = patch.display_name
    if patch.avatar is not None:
        user.avatar = patch.avatar
    session.commit()
    return profile(user, session)
