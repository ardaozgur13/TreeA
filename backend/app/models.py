"""Veritabanı tabloları (doküman bölüm 8). Kimlikler uuid4 metni, zamanlar UTC.

Doküman tablosuna ek iç alanlar (öğrenciye hiç gitmez):
- users.label, users.deletable_after, users.llm_calls: demo etiketi, 24 saat sınırı, LLM çağrı sayacı (API-14)
- levels.leaf_start: level başındaki yapraklar, concept_changes.leaf_before için (bölüm 20.2 madde 5)
- steps.spec: adımın PlanStep'i (apply_answer ve design_step girdisi)
"""
import uuid
from datetime import datetime, timezone
from typing import Any, Optional

from sqlalchemy import JSON, Column, UniqueConstraint
from sqlmodel import Field, SQLModel


def new_id() -> str:
    return uuid.uuid4().hex


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _json(nullable: bool = True) -> Any:
    return Field(default=None, sa_column=Column(JSON, nullable=nullable))


class User(SQLModel, table=True):
    __tablename__ = "users"
    id: str = Field(default_factory=new_id, primary_key=True)
    username: str = Field(index=True, unique=True, max_length=40)
    password_hash: str
    display_name: str = Field(max_length=24)
    avatar: str = "sprout"
    role: str = "student"  # student, jury, stage, demo_copy, admin
    label: Optional[str] = None
    deletable_after: Optional[datetime] = None
    llm_calls: int = 0
    title: Optional[str] = None  # mağazadan alınan ön ad anahtarı ("senior" gibi)
    created_at: datetime = Field(default_factory=utcnow)


class Purchase(SQLModel, table=True):
    """Token ile alınan ön ad ya da simge. Bakiye: rozet ödülleri - fiyatların toplamı."""
    __tablename__ = "purchases"
    user_id: str = Field(foreign_key="users.id", primary_key=True)
    kind: str = Field(primary_key=True)  # title, avatar
    key: str = Field(primary_key=True)
    price: int
    created_at: datetime = Field(default_factory=utcnow)


class Course(SQLModel, table=True):
    __tablename__ = "courses"
    id: str = Field(default_factory=new_id, primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True)
    topic: str
    supported: bool = True
    step_count: int = 2
    status: str = "placement"  # placement, active
    created_at: datetime = Field(default_factory=utcnow)


class ConceptRow(SQLModel, table=True):
    __tablename__ = "concepts"
    __table_args__ = (UniqueConstraint("course_id", "key"),)
    id: str = Field(default_factory=new_id, primary_key=True)
    course_id: str = Field(foreign_key="courses.id", index=True)
    key: str
    name: str
    description: str = ""
    prerequisites: Optional[list] = _json()
    order_index: int = 0
    misconception_tags: Optional[list] = _json()


class PlacementItem(SQLModel, table=True):
    __tablename__ = "placement_items"
    id: str = Field(default_factory=new_id, primary_key=True)
    course_id: str = Field(foreign_key="courses.id", index=True)
    concept_key: str
    public: Optional[dict] = _json()
    secret: Optional[dict] = _json()
    answer_option: Optional[str] = None
    correct: Optional[bool] = None


class MasteryRow(SQLModel, table=True):
    __tablename__ = "mastery"
    course_id: str = Field(foreign_key="courses.id", primary_key=True)
    concept_key: str = Field(primary_key=True)
    status: str = "unseen"
    score: Optional[int] = None
    interval: int = 1
    next_review_level: Optional[int] = None
    fail_streak: int = 0


class MisconceptionRow(SQLModel, table=True):
    __tablename__ = "misconceptions"
    course_id: str = Field(foreign_key="courses.id", primary_key=True)
    concept_key: str = Field(primary_key=True)
    tag: str = Field(primary_key=True)
    evidence_count: int = 0
    status: str = "suspected"
    targeted_levels: int = 0


class Level(SQLModel, table=True):
    __tablename__ = "levels"
    __table_args__ = (UniqueConstraint("course_id", "seq"),)
    id: str = Field(default_factory=new_id, primary_key=True)
    course_id: str = Field(foreign_key="courses.id", index=True)
    seq: int
    title: str = ""
    plan: Optional[dict] = _json()
    side: str = "center"
    note: str = ""
    based_on_attempt_id: Optional[str] = None
    status: str = "active"  # active, done
    xp_earned: int = 0
    leaf_start: Optional[dict] = _json()
    finished_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=utcnow)


class Step(SQLModel, table=True):
    __tablename__ = "steps"
    __table_args__ = (UniqueConstraint("level_id", "idx"),)
    id: str = Field(default_factory=new_id, primary_key=True)
    level_id: str = Field(foreign_key="levels.id", index=True)
    idx: int
    role: str
    concept_key: str
    context: str = ""
    spec: Optional[dict] = _json()
    public: Optional[dict] = _json()
    secret: Optional[dict] = _json()
    status: str = "generating"  # generating, ready, fallback
    generating_since: Optional[datetime] = Field(default_factory=utcnow)
    hint_opened_at: Optional[datetime] = None


class Attempt(SQLModel, table=True):
    __tablename__ = "attempts"
    __table_args__ = (UniqueConstraint("user_id", "step_id"), UniqueConstraint("user_id", "request_id"))
    id: str = Field(default_factory=new_id, primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True)
    step_id: str = Field(foreign_key="steps.id", index=True)
    concept_key: str
    answer_option: Optional[str] = None
    correct: bool = False
    misconception_tag: Optional[str] = None
    hint_used: bool = False
    xp: int = 0
    duration_ms: int = 0
    request_id: str
    response_json: Optional[dict] = _json()
    created_at: datetime = Field(default_factory=utcnow)


class AgentTrace(SQLModel, table=True):
    __tablename__ = "agent_traces"
    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: str = Field(foreign_key="users.id", index=True)
    level_id: Optional[str] = Field(default=None, foreign_key="levels.id")
    step_id: Optional[str] = Field(default=None, foreign_key="steps.id")
    kind: str
    text: str
    payload: Optional[dict] = _json()
    sensitive: bool = False
    created_at: datetime = Field(default_factory=utcnow)
