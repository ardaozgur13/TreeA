"""Veritabanı satırlarından öğrenciye giden yanıtları kurar. Puan, rol ve etiket buradan çıkmaz."""
from sqlalchemy import func
from sqlmodel import Session, select

from app.auth import can_view_trace
from app.models import Attempt, Course, Level, MasteryRow, PlacementItem, Step, User
from app.orchestrator import active_level, level_steps, load_graph
from contracts.schemas import (ConceptView, LevelNode, PlacementQuestion, StateResponse, StepPublic,
                               StepSlot, leaf_level)


def concept_views(session: Session, course: Course) -> list[ConceptView]:
    graph = load_graph(session, course)
    rows = {m.concept_key: m for m in session.exec(
        select(MasteryRow).where(MasteryRow.course_id == course.id)).all()}
    out = []
    for c in graph.concepts:
        m = rows.get(c.key)
        status = m.status if m else "unseen"
        out.append(ConceptView(key=c.key, name=c.name, status=status,
                               leaf_level=leaf_level(status, m.score if m else None),
                               prerequisites=list(c.prerequisites)))
    return out


def course_xp(session: Session, course: Course) -> int:
    return session.exec(
        select(func.coalesce(func.sum(Attempt.xp), 0)).join(Step, Step.id == Attempt.step_id)
        .join(Level, Level.id == Step.level_id).where(Level.course_id == course.id)).one()


def _level_nodes(session: Session, course: Course) -> list[LevelNode]:
    nodes = []
    for lv in session.exec(select(Level).where(Level.course_id == course.id).order_by(Level.seq)).all():
        steps = level_steps(session, lv)
        correct = session.exec(
            select(func.count()).select_from(Attempt).join(Step, Step.id == Attempt.step_id)
            .where(Step.level_id == lv.id, Attempt.correct == True)).one()  # noqa: E712
        nodes.append(LevelNode(seq=lv.seq, title=lv.title, note=lv.note, status=lv.status, side=lv.side,
                               step_count=len(steps), correct=correct, xp_earned=lv.xp_earned))
    return nodes


def _slots(session: Session, course: Course) -> list[StepSlot]:
    level = active_level(session, course)
    if level is None:
        return []
    answered = set(session.exec(
        select(Attempt.step_id).join(Step, Step.id == Attempt.step_id).where(Step.level_id == level.id)).all())
    return [StepSlot(id=s.id, idx=s.idx, status=s.status, answered=s.id in answered,
                     hint_opened=s.hint_opened_at is not None,
                     step=None if s.status == "generating" or not s.public else StepPublic.model_validate(s.public))
            for s in level_steps(session, level)]


def state_response(session: Session, course: Course, user: User) -> StateResponse:
    placement = []
    if course.status == "placement":
        rows = session.exec(select(PlacementItem).where(PlacementItem.course_id == course.id)
                            .order_by(PlacementItem.id)).all()
        placement = [PlacementQuestion(id=r.id, step=StepPublic.model_validate(r.public)) for r in rows]
    return StateResponse(
        course_id=course.id, topic=course.topic, supported=course.supported, status=course.status,
        display_name=user.display_name, avatar=user.avatar, label=user.label,
        can_view_trace=can_view_trace(user), xp=course_xp(session, course),
        concepts=concept_views(session, course), placement=placement,
        levels=_level_nodes(session, course), active_steps=_slots(session, course))
