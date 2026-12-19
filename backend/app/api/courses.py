"""POST /api/courses, POST /api/courses/{id}/placement, GET /api/courses/{id}/state (API-6, API-9)."""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.concurrency import run_in_threadpool
from sqlmodel import Session, select

from app import orchestrator
from app.auth import current_user, owned_course
from app.db import get_session
from app.models import Course, PlacementItem, User, new_id
from app.api.views import state_response
from contracts.schemas import CourseRequest, Graph, PlacementRequest, PlacementResult, StateResponse, StepSecret

router = APIRouter(prefix="/api/courses")

MAP_LIMIT = "Bu hesapla çıkarılabilecek harita sayısı doldu. Python ve makine öğrenmesi haritası açık."
MAP_UNAVAILABLE = "Bu konu için şu an harita çıkarılamadı. Biraz sonra yeniden dene."


async def _curriculum(topic: str, user_id: str) -> Graph:
    from app.agents.curriculum import curriculum, is_supported
    from app.llm import LLMError
    try:
        if is_supported(topic):
            return await curriculum(topic)
        if not await run_in_threadpool(orchestrator.take_llm_budget, user_id):
            raise HTTPException(status_code=429, detail=MAP_LIMIT)
        async with orchestrator._slots:
            return await curriculum(topic)
    except LLMError:
        raise HTTPException(status_code=503, detail=MAP_UNAVAILABLE)


def _placement_items():
    from app.placement import placement_items
    return placement_items()


def _create(session: Session, user: User, body: CourseRequest, graph: Graph) -> StateResponse:
    course = Course(user_id=user.id, topic=body.topic.strip(), supported=graph.supported,
                    step_count=body.step_count, status="placement" if graph.supported else "active")
    session.add(course)
    session.flush()
    orchestrator.save_graph(session, course, graph)
    if graph.supported:
        for i, (concept, step) in enumerate(_placement_items()):
            session.add(PlacementItem(id=f"p{i}_{new_id()}", course_id=course.id, concept_key=concept,
                                      public=step.public.model_dump(mode="json"),
                                      secret=step.secret.model_dump(mode="json")))
    session.commit()
    return state_response(session, course, user)


@router.post("", response_model=StateResponse)
async def create_course(body: CourseRequest, user: User = Depends(current_user),
                        session: Session = Depends(get_session)):
    graph = await _curriculum(body.topic.strip(), user.id)  # LLM beklenirken veritabanı işlemi açık değil
    return await run_in_threadpool(_create, session, user, body, graph)


def _placement(session: Session, user: User, course_id: str, body: PlacementRequest):
    course = owned_course(session, user, course_id)
    if course.status != "placement":
        raise HTTPException(status_code=409, detail="Yerleştirme zaten tamamlandı.")
    items = session.exec(select(PlacementItem).where(PlacementItem.course_id == course.id)
                         .order_by(PlacementItem.id)).all()
    by_id = {i.id: i for i in items}
    answers = {}
    for a in body.answers:
        if a.id not in by_id:
            raise HTTPException(status_code=422, detail="Geçersiz yerleştirme sorusu.")
        answers[a.id] = a.answer_option
    results = []
    for item in items:
        secret = StepSecret.model_validate(item.secret)
        option = answers.get(item.id)
        if option is not None and option not in secret.option_tags:
            raise HTTPException(status_code=422, detail="Geçersiz şık.")
        item.answer_option = option
        item.correct = option is not None and option == secret.correct_option
        session.add(item)
        results.append(PlacementResult(concept=item.concept_key, correct=item.correct))
    _, place, _ = orchestrator._planner()
    state = place(orchestrator.load_graph(session, course), results)
    orchestrator.save_state(session, course, state)
    course.status = "active"
    session.add(course)
    level = orchestrator.open_level(session, course, user, state)
    session.commit()
    return state_response(session, course, user), level.id


@router.post("/{course_id}/placement", response_model=StateResponse)
async def placement(course_id: str, body: PlacementRequest, user: User = Depends(current_user),
                    session: Session = Depends(get_session)):
    state, level_id = await run_in_threadpool(_placement, session, user, course_id, body)
    orchestrator.schedule(level_id)
    return state


def _state(session: Session, user: User, course_id: str) -> StateResponse:
    course = owned_course(session, user, course_id)
    orchestrator.expire_stale(session, course, user)
    session.commit()
    return state_response(session, course, user)


@router.get("/{course_id}/state", response_model=StateResponse)
async def get_state(course_id: str, user: User = Depends(current_user), session: Session = Depends(get_session)):
    return await run_in_threadpool(_state, session, user, course_id)
