"""Üretim akışı ve öğrenci durumunun veritabanıyla eşlenmesi (doküman bölüm 11.2).

- Planlayıcı saf koddur (Öztürk-Codex); burada state okunur, plan alınır, sonuç yazılır.
- Yeni level ve `generating` adımları cevapla aynı işlemde açılır, yanıt hemen döner.
- Üretim `asyncio.create_task` ile arka planda, adım adım yapılır. LLM beklenirken
  veritabanı işlemi açık tutulmaz; kayıt `UPDATE ... WHERE status = 'generating'` ile koşulludur.
- 60 saniyeyi geçen adım `state` isteğinde yedeğe çevrilir.
- Aynı anda en çok 4 üretim, kullanıcı başına en çok 60 LLM çağrısı; sonrası yedek soru.
"""
from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Optional

from sqlalchemy import update
from sqlmodel import Session, select

from app.db import engine
from app.models import (AgentTrace, Attempt, ConceptRow, Course, Level, MasteryRow, MisconceptionRow,
                        Step, User, utcnow)
from contracts.schemas import (Concept, DesignResult, Graph, LearnerState, LevelPlan, LevelResult,
                               Mastery, Misconception, PlanStep, TraceEvent, VerifiedStep, leaf_level)

log = logging.getLogger("treeway.orchestrator")

STALE_AFTER = timedelta(seconds=60)
MAX_PARALLEL = 4
LLM_CALL_LIMIT = 60

_slots = asyncio.Semaphore(MAX_PARALLEL)
_tasks: set[asyncio.Task] = set()


# ---------------------------------------------------------------- bağımlı modüller
# Gerçek modüller import edilir. Testte yerlerine sahte konabilir (monkeypatch); canlıda
# sahte kod yoktur: modül yoksa adım doğrudan yedeğe düşer ve iz bunu açıkça yazar.

def _planner():
    from app import learner_model, planner
    return planner.plan, learner_model.place, learner_model.apply_answer


async def _design(spec: PlanStep, state: LearnerState, emit: Callable) -> DesignResult:
    from app.agents.designer import design_step
    return await design_step(spec, state, emit)


def _fallback(spec: PlanStep) -> VerifiedStep:
    from app.fallback import get_fallback
    return get_fallback(spec)


def _badges(history) -> set[str]:
    try:
        from app import stats
    except ImportError:
        return set()
    return {b.key for b in stats.badges(history) if b.earned}


def badge_list(history):
    try:
        from app import stats
    except ImportError:
        return []
    return stats.badges(history)


# ---------------------------------------------------------------- state <-> veritabanı

def load_graph(session: Session, course: Course) -> Graph:
    rows = session.exec(
        select(ConceptRow).where(ConceptRow.course_id == course.id).order_by(ConceptRow.order_index)
    ).all()
    return Graph(topic=course.topic, supported=course.supported, concepts=[
        Concept(key=r.key, name=r.name, description=r.description, order_index=r.order_index,
                prerequisites=list(r.prerequisites or []), misconception_tags=list(r.misconception_tags or []))
        for r in rows])


def save_graph(session: Session, course: Course, graph: Graph) -> None:
    for c in graph.concepts:
        session.add(ConceptRow(course_id=course.id, key=c.key, name=c.name, description=c.description,
                               prerequisites=list(c.prerequisites), order_index=c.order_index,
                               misconception_tags=list(c.misconception_tags)))
        session.add(MasteryRow(course_id=course.id, concept_key=c.key))


def active_level(session: Session, course: Course) -> Optional[Level]:
    return session.exec(
        select(Level).where(Level.course_id == course.id, Level.status == "active").order_by(Level.seq.desc())
    ).first()


def level_steps(session: Session, level: Level) -> list[Step]:
    return list(session.exec(select(Step).where(Step.level_id == level.id).order_by(Step.idx)).all())


def load_state(session: Session, course: Course) -> LearnerState:
    graph = load_graph(session, course)
    mastery = {m.concept_key: m for m in session.exec(
        select(MasteryRow).where(MasteryRow.course_id == course.id)).all()}
    tags = session.exec(select(MisconceptionRow).where(MisconceptionRow.course_id == course.id)).all()
    current: list[LevelResult] = []
    level = active_level(session, course)
    if level is not None:
        rows = session.exec(
            select(Attempt).join(Step, Step.id == Attempt.step_id)
            .where(Step.level_id == level.id).order_by(Step.idx)).all()
        current = [LevelResult(concept=a.concept_key, correct=a.correct) for a in rows]
    contexts = session.exec(
        select(Step.context).join(Level, Level.id == Step.level_id)
        .where(Level.course_id == course.id, Step.context != "")
        .order_by(Level.seq.desc(), Step.idx.desc()).limit(6)).all()
    return LearnerState(
        graph=graph,
        mastery=[Mastery(concept=c.key, status=mastery[c.key].status, score=mastery[c.key].score,
                         interval=mastery[c.key].interval, next_review_level=mastery[c.key].next_review_level,
                         fail_streak=mastery[c.key].fail_streak) if c.key in mastery else Mastery(concept=c.key)
                 for c in graph.concepts],
        misconceptions=[Misconception(concept=t.concept_key, tag=t.tag, evidence_count=t.evidence_count,
                                      status=t.status, targeted_levels=t.targeted_levels) for t in tags],
        current_level=current,
        recent_contexts=list(reversed(contexts)),
    )


def save_state(session: Session, course: Course, state: LearnerState) -> None:
    for m in state.mastery:
        row = session.get(MasteryRow, (course.id, m.concept)) or MasteryRow(course_id=course.id, concept_key=m.concept)
        row.status, row.score, row.interval = m.status, m.score, m.interval
        row.next_review_level, row.fail_streak = m.next_review_level, m.fail_streak
        session.add(row)
    for t in state.misconceptions:
        row = session.get(MisconceptionRow, (course.id, t.concept, t.tag)) or MisconceptionRow(
            course_id=course.id, concept_key=t.concept, tag=t.tag)
        row.evidence_count, row.status, row.targeted_levels = t.evidence_count, t.status, t.targeted_levels
        session.add(row)


def leaves(state: LearnerState) -> dict[str, int]:
    return {m.concept: leaf_level(m.status, m.score) for m in state.mastery}


# ---------------------------------------------------------------- iz

def add_trace(session: Session, user_id: str, level_id: Optional[str], step_id: Optional[str],
              event: TraceEvent) -> None:
    session.add(AgentTrace(user_id=user_id, level_id=level_id, step_id=step_id, kind=event.kind,
                           text=event.text, payload=event.model_dump(mode="json")["payload"],
                           sensitive=event.sensitive))


def _emitter(user_id: str, level_id: str, step_id: str) -> Callable[[TraceEvent], None]:
    """emit(TraceEvent): her olay hemen ve kısa bir işlemle yazılır; Motor Odası canlı akar."""
    def emit(event: TraceEvent) -> None:
        try:
            with Session(engine) as s:
                add_trace(s, user_id, level_id, step_id, event)
                s.commit()
        except Exception:
            log.exception("iz yazılamadı")
    return emit


# ---------------------------------------------------------------- level açma

def open_level(session: Session, course: Course, user: User, state: LearnerState,
               based_on_attempt_id: Optional[str] = None) -> Level:
    """Plan alır, level satırını ve generating adımlarını açar. commit çağıranındır."""
    plan_fn, _, _ = _planner()
    seq = (session.exec(select(Level.seq).where(Level.course_id == course.id)
                        .order_by(Level.seq.desc())).first() or 0) + 1
    plan, new_state = plan_fn(state, course.step_count, seq)
    names = {c.key: c.name for c in new_state.graph.concepts}
    level = Level(course_id=course.id, seq=seq, title=names.get(plan.steps[0].concept, ""),
                  plan=plan.model_dump(mode="json"), side=plan.side, note=plan.note,
                  based_on_attempt_id=based_on_attempt_id, status="active",
                  leaf_start=leaves(new_state))
    session.add(level)
    session.flush()
    for i, spec in enumerate(plan.steps):
        session.add(Step(level_id=level.id, idx=i, role=spec.role, concept_key=spec.concept,
                         spec=spec.model_dump(mode="json"), status="generating", generating_since=utcnow()))
    save_state(session, course, new_state)
    kind = "safe_plan" if plan.safe else "plan"
    add_trace(session, user.id, level.id, None, TraceEvent(
        kind=kind, text=f"Level {seq} planlandı. {plan.reason}",
        payload={"steps": [{"concept": s.concept, "role": s.role, "difficulty": s.difficulty,
                            "target_misconception": s.target_misconception} for s in plan.steps],
                 "side": plan.side, "note": plan.note}))
    return level


def store_verified(step: Step, verified: VerifiedStep, status: str, context: str = "") -> dict[str, Any]:
    return {"public": verified.public.model_dump(mode="json"),
            "secret": verified.secret.model_dump(mode="json"),
            "status": status, "context": context or step.context}


def fill_fallback(session: Session, step: Step, user_id: str, level_id: str, why: str) -> bool:
    """Adımı yedek soruyla doldurur; yalnız hâlâ generating ise. Doldurduysa True."""
    verified = _fallback(PlanStep.model_validate(step.spec))
    values = store_verified(step, verified, "fallback")
    res = session.execute(update(Step).where(Step.id == step.id, Step.status == "generating").values(**values))
    if res.rowcount:
        add_trace(session, user_id, level_id, step.id, TraceEvent(kind="fallback", text=why))
        return True
    return False


def expire_stale(session: Session, course: Course, user: User) -> None:
    """API-9: 60 saniyeyi geçen generating adımı yedeğe çevirir. commit çağıranındır."""
    level = active_level(session, course)
    if level is None:
        return
    limit = utcnow() - STALE_AFTER
    for step in level_steps(session, level):
        since = step.generating_since
        if since is not None and since.tzinfo is None:
            since = since.replace(tzinfo=timezone.utc)
        if step.status == "generating" and (since is None or since < limit):
            fill_fallback(session, step, user.id, level.id, "Üretim 60 saniyeyi geçti, hazır soru kullanıldı.")


# ---------------------------------------------------------------- arka plan üretimi

def schedule(level_id: str) -> None:
    """Level'ın adımlarını arka planda üretir. Çağıran bir event loop içinde olmalı."""
    task = asyncio.get_running_loop().create_task(generate_level(level_id))
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)


async def wait_all() -> None:
    """Testler için: bekleyen üretimler bitene kadar bekler."""
    while _tasks:
        await asyncio.gather(*list(_tasks), return_exceptions=True)


def _read_job(level_id: str):
    with Session(engine) as s:
        level = s.get(Level, level_id)
        if level is None:
            return None
        course = s.get(Course, level.course_id)
        user = s.get(User, course.user_id)
        steps = [(st.id, PlanStep.model_validate(st.spec)) for st in level_steps(s, level)
                 if st.status == "generating"]
        return user.id, steps


def take_llm_budget(user_id: str) -> bool:
    with Session(engine) as s:
        res = s.execute(update(User).where(User.id == user_id, User.llm_calls < LLM_CALL_LIMIT)
                     .values(llm_calls=User.llm_calls + 1))
        s.commit()
        return bool(res.rowcount)


def _charge_extra(user_id: str, calls: int) -> None:
    with Session(engine) as s:
        s.execute(update(User).where(User.id == user_id).values(llm_calls=User.llm_calls + calls))
        s.commit()


def _save_result(user_id: str, level_id: str, step_id: str, result: Optional[DesignResult], why: str) -> None:
    with Session(engine) as s:
        step = s.get(Step, step_id)
        if step is None or step.status != "generating":
            return  # yedek zaten yazıldı; geç gelen üretim onu ezmez
        if result is not None and result.step is not None:
            values = store_verified(step, result.step, "ready", result.context)
            res = s.execute(update(Step).where(Step.id == step_id, Step.status == "generating").values(**values))
            if not res.rowcount:
                return
        else:
            fill_fallback(s, step, user_id, level_id, why)
        s.commit()


def _still_waiting(step_id: str) -> bool:
    """Sırada beklerken yedeğe dönmüş ya da süresi dolmuş adım için model çağrılmaz."""
    with Session(engine) as s:
        step = s.get(Step, step_id)
        return (step is not None and step.status == "generating" and step.generating_since is not None
                and as_utc(step.generating_since) > utcnow() - STALE_AFTER)


async def generate_level(level_id: str) -> None:
    job = await asyncio.to_thread(_read_job, level_id)
    if job is None or not job[1]:
        return
    user_id, steps = job
    # İlk soru tek başına üretilir; sonrakiler onun bağlamını görür ve birlikte üretilir.
    # Hepsi sırayla üretilseydi 4 soruluk level'da sonuncusu 60 saniye sınırına takılırdı.
    await _generate_step(user_id, level_id, *steps[0])
    await asyncio.gather(*(_generate_step(user_id, level_id, *step) for step in steps[1:]))


async def _generate_step(user_id: str, level_id: str, step_id: str, spec: PlanStep) -> None:
    result: Optional[DesignResult] = None
    why = "Canlı üretim denetimden geçmedi, hazır soru kullanıldı."
    async with _slots:
        try:
            if not await asyncio.to_thread(_still_waiting, step_id):
                why = "Üretim sırası 60 saniyeyi geçti, hazır soru kullanıldı."
            elif not await asyncio.to_thread(take_llm_budget, user_id):
                why = "Kullanıcının LLM çağrı sınırı doldu, hazır soru kullanıldı."
            else:
                state = await asyncio.to_thread(_state_for_level, level_id)
                result = await _design(spec, state, _emitter(user_id, level_id, step_id))
                # Soru başına çağrı: her deneme bir, öğrenci durumunu okuma bir (attempts + 1).
                # Bütçeden 1 baştan alındı; kalan attempts kadar eklenir.
                if result is not None and result.attempts > 0:
                    await asyncio.to_thread(_charge_extra, user_id, result.attempts)
        except Exception:
            log.exception("üretim hatası")
            why = "Canlı üretimde bir sorun oldu, hazır soru kullanıldı."
            result = None
    try:
        await asyncio.to_thread(_save_result, user_id, level_id, step_id, result, why)
    except Exception:
        log.exception("adım kaydedilemedi")


def _state_for_level(level_id: str) -> LearnerState:
    with Session(engine) as s:
        level = s.get(Level, level_id)
        return load_state(s, s.get(Course, level.course_id))


# ---------------------------------------------------------------- yardımcı

def as_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is not None and dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt
