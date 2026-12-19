"""POST /api/steps/{id}/hint ve /api/steps/{id}/answer (API-7, API-10).

Cevap tek veritabanı işleminde işlenir: deneme, puan, yanılgı, rozet farkı ve (level bittiyse)
yeni level. Aynı request_id ikinci kez gelirse kayıtlı yanıt aynen döner.
"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from app import orchestrator
from app.auth import current_user, load_history, owned_step
from app.db import get_session
from app.models import Attempt, Step, User, utcnow
from contracts.schemas import (AnswerRequest, AnswerResponse, ConceptChange, HintResponse, LevelSummary,
                               PlanStep, StepSecret, TraceEvent, leaf_level)

router = APIRouter(prefix="/api/steps")

NOT_READY = "Soru henüz hazır değil."
ALREADY = "Bu soru zaten cevaplandı."
NEXT_HINT = "Sıradaki dalın cevaplarına göre hazırlanıyor."


def _hint(session: Session, user: User, step_id: str) -> HintResponse:
    step, _, _ = owned_step(session, user, step_id)
    if step.status == "generating" or not step.secret:
        raise HTTPException(status_code=409, detail=NOT_READY)
    if step.hint_opened_at is None:
        step.hint_opened_at = utcnow()
        session.add(step)
        session.commit()
    return HintResponse(hint=StepSecret.model_validate(step.secret).hint)


@router.post("/{step_id}/hint", response_model=HintResponse)
async def hint(step_id: str, user: User = Depends(current_user), session: Session = Depends(get_session)):
    return await run_in_threadpool(_hint, session, user, step_id)


def _stored(session: Session, user: User, request_id: str) -> AnswerResponse | None:
    a = session.exec(select(Attempt).where(Attempt.user_id == user.id, Attempt.request_id == request_id)).first()
    return AnswerResponse.model_validate(a.response_json) if a and a.response_json else None


def _answer(session: Session, user: User, step_id: str, body: AnswerRequest):
    step, level, course = owned_step(session, user, step_id)
    stored = _stored(session, user, body.request_id)
    if stored is not None:
        return stored, None
    if step.status == "generating" or not step.secret or level.status != "active":
        raise HTTPException(status_code=409, detail=NOT_READY if level.status == "active" else ALREADY)
    steps = orchestrator.level_steps(session, level)
    answered = set(session.exec(select(Attempt.step_id).where(
        Attempt.user_id == user.id, Attempt.step_id.in_([s.id for s in steps]))).all())
    if step.id in answered:
        raise HTTPException(status_code=409, detail=ALREADY)
    if any(s.id not in answered for s in steps if s.idx < step.idx):
        raise HTTPException(status_code=409, detail="Önce önceki soruyu cevapla.")

    secret = StepSecret.model_validate(step.secret)
    if body.answer_option is not None and body.answer_option not in secret.option_tags:
        raise HTTPException(status_code=422, detail="Geçersiz şık.")
    _, _, apply_answer = orchestrator._planner()
    from app.evaluator import evaluate
    hint_used = step.hint_opened_at is not None
    ev = evaluate(secret, body.answer_option, hint_used)

    badges_before = orchestrator._badges(load_history(session, user))
    level_end = all(s.id in answered or s.id == step.id for s in steps)
    state = orchestrator.load_state(session, course)
    spec = PlanStep.model_validate(step.spec)
    state = apply_answer(state, spec, ev, level.seq, level_end)
    orchestrator.save_state(session, course, state)

    attempt = Attempt(user_id=user.id, step_id=step.id, concept_key=step.concept_key,
                      answer_option=body.answer_option, correct=ev.correct,
                      misconception_tag=ev.misconception_tag, hint_used=hint_used, xp=ev.xp,
                      duration_ms=min(body.duration_ms, 5 * 60 * 1000), request_id=body.request_id)
    session.add(attempt)
    session.flush()
    m = next(x for x in state.mastery if x.concept == step.concept_key)
    orchestrator.add_trace(session, user.id, level.id, step.id, TraceEvent(
        kind="evidence", text=("Doğru cevap." if ev.correct else "Bilmiyorum." if ev.dont_know else "Yanlış cevap.")
        + (f" Seçilen şıkkın etiketi: {ev.misconception_tag}." if ev.misconception_tag else ""),
        payload={"option": body.answer_option, "tag": ev.misconception_tag, "hint_used": hint_used}))
    orchestrator.add_trace(session, user.id, level.id, step.id, TraceEvent(
        kind="update", text=f"Öğrenci modeli güncellendi: {step.concept_key} puanı {m.score}.",
        payload={"concept": step.concept_key, "score": m.score, "status": m.status, "delta": ev.score_delta}))

    summary = None
    new_level_id = None
    if level_end:
        level.status, level.finished_at = "done", utcnow()
        level.xp_earned = sum(a.xp for a in session.exec(select(Attempt).where(
            Attempt.user_id == user.id, Attempt.step_id.in_([s.id for s in steps]))).all())
        session.add(level)
        summary = _summary(level, steps, state, session, user)
        new_level = orchestrator.open_level(session, course, user, state, based_on_attempt_id=attempt.id)
        new_level_id = new_level.id

    session.flush()
    earned_after = orchestrator.badge_list(load_history(session, user))
    new_badges = [b for b in earned_after if b.earned and b.key not in badges_before]
    response = AnswerResponse(correct=ev.correct, correct_option=secret.correct_option,
                              explanation=secret.explanation, xp=ev.xp, level_complete=level_end,
                              summary=summary if level_end else None, new_badges=new_badges)
    attempt.response_json = response.model_dump(mode="json")
    session.add(attempt)
    session.commit()
    return response, new_level_id


def _summary(level, steps: list[Step], state, session: Session, user: User) -> LevelSummary:
    names = {c.key: c.name for c in state.graph.concepts}
    start = level.leaf_start or {}
    now = {m.concept: leaf_level(m.status, m.score) for m in state.mastery}
    status = {m.concept: m.status for m in state.mastery}
    seen: list[str] = []
    for s in steps:
        if s.concept_key not in seen:
            seen.append(s.concept_key)
    attempts = session.exec(select(Attempt).where(Attempt.user_id == user.id,
                                                  Attempt.step_id.in_([s.id for s in steps]))).all()
    return LevelSummary(
        title=f"Level {level.seq}: {level.title}", xp_earned=level.xp_earned,
        correct=sum(1 for a in attempts if a.correct), total=len(steps),
        concept_changes=[ConceptChange(concept_name=names.get(k, k), leaf_before=start.get(k, 0),
                                       leaf_after=now.get(k, 0), status=status.get(k, "learning")) for k in seen],
        next_hint=NEXT_HINT)


@router.post("/{step_id}/answer", response_model=AnswerResponse)
async def answer(step_id: str, body: AnswerRequest, user: User = Depends(current_user),
                 session: Session = Depends(get_session)):
    try:
        response, new_level_id = await run_in_threadpool(_answer, session, user, step_id, body)
    except IntegrityError:
        # Aynı anda gelen ikinci istek: ilki kazandı. Aynı request_id ise kayıtlı yanıt döner.
        session.rollback()
        stored = await run_in_threadpool(_stored, session, user, body.request_id)
        if stored is None:
            raise HTTPException(status_code=409, detail=ALREADY)
        return stored
    if new_level_id is not None:
        orchestrator.schedule(new_level_id)
    return response
