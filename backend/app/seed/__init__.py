"""Seed: takım hesapları ve sahne şablonu (API-11, API-12).

Çalıştırma (backend/ klasöründen): python -m app.seed      hesapları ve şablonu kurar
                                   python -m app.seed --list sahne hesaplarının kimliklerini yazar
Şifreler ve sahne hesabı adları yalnız .env'den gelir; repoya yazılmaz. Yeniden çalışınca var olanı bozmaz.

Sahne şablonu bölüm 13'teki tarifle, LLM kullanmadan, hazır sorularla kurulur: yerleştirme, level 1-2
ve level 3'ün ilk sorusu cevaplanır; level 3'ün son sorusu (Fonksiyonlar) açık kalır. "ayse" ve "mehmet"
demoları ile STAGE_USER_n hesapları (ve _b, _c yedekleri) bu şablonun kopyasıdır.
"""
import os
import secrets

from sqlmodel import Session, select

from app import orchestrator

from app.auth import hash_password
from app.db import engine, init_db
from app.models import Course, PlacementItem, Step, User, new_id
from app.seed.clone import TEMPLATE_LABEL, clone_learning
from contracts.schemas import AnswerRequest, StepSecret

SCENE_TOPIC = "Python'dan makine öğrenmesine"
STAGE_NAMES = {1: "Ayşe", 2: "Mehmet"}


class SeedError(RuntimeError):
    pass


def _user(session: Session, username: str, password: str, role: str, display: str, min_len: int = 8) -> str:
    existing = session.exec(select(User).where(User.username == username)).first()
    if existing is not None:
        return "var"
    if len(password) < min_len:
        raise SeedError(f"{role} şifresi en az {min_len} karakter olmalı.")
    session.add(User(username=username, password_hash=hash_password(password), display_name=display, role=role))
    return "açıldı"


def _fill_generating(session: Session, course: Course, user: User) -> None:
    level = orchestrator.active_level(session, course)
    for step in orchestrator.level_steps(session, level):
        if step.status == "generating":
            orchestrator.fill_fallback(session, step, user.id, level.id, "Sahne şablonu: hazır soru.")
    session.commit()


def _answer(session: Session, user: User, step: Step, correct: bool, hint: bool = False) -> None:
    from app.api.steps import _answer as answer_step, _hint
    if hint:
        _hint(session, user, step.id)
    secret = StepSecret.model_validate(step.secret)
    option = secret.correct_option if correct else next(o for o in secret.option_tags if o != secret.correct_option)
    answer_step(session, user, step.id, AnswerRequest(answer_option=option, duration_ms=20000,
                                                       request_id=f"seed-{new_id()}"))


def build_template(session: Session) -> User:
    """Bölüm 13 tarifini oynar. Tarif tutmazsa SeedError."""
    from app.agents.curriculum import PYTHON_ML_GRAPH
    from app.placement import placement_items
    from app.api.courses import _placement
    from contracts.schemas import PlacementAnswer, PlacementRequest

    user = User(username=f"tpl_{secrets.token_hex(6)}", password_hash=hash_password(secrets.token_urlsafe(24)),
                display_name="Sahne", role="stage", label=TEMPLATE_LABEL)
    session.add(user)
    session.flush()
    course = Course(user_id=user.id, topic=SCENE_TOPIC, supported=True, step_count=2, status="placement")
    session.add(course)
    session.flush()
    orchestrator.save_graph(session, course, PYTHON_ML_GRAPH)
    for i, (concept, step) in enumerate(placement_items()):
        session.add(PlacementItem(id=f"p{i}_{new_id()}", course_id=course.id, concept_key=concept,
                                  public=step.public.model_dump(mode="json"), secret=step.secret.model_dump(mode="json")))
    session.commit()

    right = {"operators", "loops"}
    answers = []
    for item in session.exec(select(PlacementItem).where(PlacementItem.course_id == course.id)).all():
        secret = StepSecret.model_validate(item.secret)
        wrong = next(o for o in secret.option_tags if o != secret.correct_option)
        answers.append(PlacementAnswer(id=item.id, answer_option=secret.correct_option
                                       if item.concept_key in right else wrong))
    _placement(session, user, course.id, PlacementRequest(answers=answers))

    expected = [["lists", "operators"], ["functions", "conditions"], ["dicts", "functions"]]
    for n, concepts in enumerate(expected, start=1):
        _fill_generating(session, course, user)
        level = orchestrator.active_level(session, course)
        steps = orchestrator.level_steps(session, level)
        got = [s.concept_key for s in steps]
        if got != concepts:
            raise SeedError(f"Sahne tarifi tutmadı: level {n} {got}, beklenen {concepts}.")
        for i, step in enumerate(steps):
            if n == 3 and i == 1:
                break  # level 3'ün son sorusu sahnede cevaplanır
            _answer(session, user, step, correct=True, hint=(n == 2 and step.concept_key == "functions"))
            session.expire_all()
    _fill_generating(session, course, user)
    session.commit()
    return user


def seed() -> list[str]:
    init_db()
    report = []
    with Session(engine) as s:
        env = os.environ
        if env.get("ADMIN_PASSWORD"):
            report.append(f"admin: {_user(s, env.get('ADMIN_USER', 'admin'), env['ADMIN_PASSWORD'], 'admin', 'Takım', 16)}")
        if env.get("STUDENT_PASSWORD"):
            report.append(f"student: {_user(s, env.get('STUDENT_USER', 'ogrenci'), env['STUDENT_PASSWORD'], 'student', 'Öğrenci')}")
        if env.get("JURY_PASSWORD"):
            report.append(f"jury: {_user(s, env.get('JURY_USER', 'jury1'), env['JURY_PASSWORD'], 'jury', 'Jüri')}")
        s.commit()

        template = s.exec(select(User).where(User.role == "stage", User.label == TEMPLATE_LABEL)).first()
        if template is None:
            template = build_template(s)
            report.append("sahne şablonu: kuruldu")
        else:
            report.append("sahne şablonu: var")

        stage_pw = env.get("STAGE_PASSWORD", "")
        for n in (1, 2):
            base = env.get(f"STAGE_USER_{n}")
            if not base:
                continue
            if len(stage_pw) < 8:
                raise SeedError("STAGE_PASSWORD en az 8 karakter olmalı.")
            for suffix in ("", "_b", "_c"):
                name = base + suffix
                if s.exec(select(User).where(User.username == name)).first() is not None:
                    report.append(f"sahne {n}{suffix}: var")
                    continue
                u = User(username=name, password_hash=hash_password(stage_pw), display_name=STAGE_NAMES[n],
                         role="stage", label="sahne")
                s.add(u)
                s.flush()
                clone_learning(s, template, u)
                s.commit()
                report.append(f"sahne {n}{suffix}: açıldı")
    return report


def list_stage() -> list[str]:
    init_db()
    with Session(engine) as s:
        rows = s.exec(select(User).where(User.role == "stage").order_by(User.username)).all()
        return [f"{u.username}\t{u.id}\t{u.label or ''}" for u in rows]
