"""API-11: bir hesabın bütün öğrenme durumunu yeni kimliklerle başka bir hesaba kopyalar.

Kurs, kavram, yerleştirme, ustalık, yanılgı, level, adım, deneme ve iz satırları kopyalanır;
aradaki bağlar (level, adım, deneme) yeni kimliklere çevrilir. Asıl hesap değişmez.
Rozetler denemelerden hesaplandığı için kopyada kendiliğinden aynıdır ve yeniden kutlanmaz.
"""
from sqlmodel import Session, select

from app.models import (AgentTrace, Attempt, ConceptRow, Course, Level, MasteryRow, MisconceptionRow,
                        PlacementItem, Step, User, new_id)

TEMPLATE_LABEL = "sahne şablonu"


def _copy(row, **changes):
    data = row.model_dump()
    data.update(changes)
    return type(row)(**data)


def clone_learning(session: Session, src: User, dst: User) -> None:
    """src'nin bütün kurslarını dst'ye kopyalar. commit çağıranındır."""
    level_map: dict[str, str] = {}
    step_map: dict[str, str] = {}
    attempt_map: dict[str, str] = {}
    courses = session.exec(select(Course).where(Course.user_id == src.id).order_by(Course.created_at)).all()
    for course in courses:
        new_course = _copy(course, id=new_id(), user_id=dst.id)
        session.add(new_course)
        session.flush()
        for r in session.exec(select(ConceptRow).where(ConceptRow.course_id == course.id)).all():
            session.add(_copy(r, id=new_id(), course_id=new_course.id))
        for r in session.exec(select(PlacementItem).where(PlacementItem.course_id == course.id)).all():
            session.add(_copy(r, id=r.id[:3] + new_id(), course_id=new_course.id))
        for r in session.exec(select(MasteryRow).where(MasteryRow.course_id == course.id)).all():
            session.add(_copy(r, course_id=new_course.id))
        for r in session.exec(select(MisconceptionRow).where(MisconceptionRow.course_id == course.id)).all():
            session.add(_copy(r, course_id=new_course.id))
        levels = session.exec(select(Level).where(Level.course_id == course.id)).all()
        for lv in levels:
            level_map[lv.id] = new_id()
        for lv in levels:
            for st in session.exec(select(Step).where(Step.level_id == lv.id)).all():
                step_map[st.id] = new_id()
        attempts = session.exec(select(Attempt).where(Attempt.user_id == src.id)).all()
        for a in attempts:
            if a.step_id in step_map:
                attempt_map[a.id] = new_id()
        for lv in levels:
            session.add(_copy(lv, id=level_map[lv.id], course_id=new_course.id,
                              based_on_attempt_id=attempt_map.get(lv.based_on_attempt_id)))
        session.flush()
        for lv in levels:
            for st in session.exec(select(Step).where(Step.level_id == lv.id)).all():
                session.add(_copy(st, id=step_map[st.id], level_id=level_map[lv.id]))
        session.flush()
        for a in attempts:
            if a.id in attempt_map:
                session.add(_copy(a, id=attempt_map[a.id], user_id=dst.id, step_id=step_map[a.step_id],
                                  request_id=f"copy-{new_id()}"))
    session.flush()
    for t in session.exec(select(AgentTrace).where(AgentTrace.user_id == src.id).order_by(AgentTrace.id)).all():
        if t.level_id is not None and t.level_id not in level_map:
            continue
        session.add(_copy(t, id=None, user_id=dst.id, level_id=level_map.get(t.level_id),
                          step_id=step_map.get(t.step_id)))
