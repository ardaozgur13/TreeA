# VARSAYIM: Doküman modellerin adlarını ve v1.1 alan değişikliklerini veriyor, alanların
# tamamını vermiyor. Eksik alanlar bölüm 3, 5, 6, 8, 9, 10, 11 ve 20'ye göre tamamlandı.
# VARSAYIM: Şık kimlikleri "1"-"4" metinleridir (klavye kısayolu 1-4 ile birebir).
# VARSAYIM: CourseRequest.step_count 2, 3 ya da 4 olabilir (hızlı mod 2).
# VARSAYIM: Rol adları (misconception, backstep, new, review) yalnız sunucu içindedir.
"""TreeWay sözleşmesi: bütün modüllerin ve arayüzün paylaştığı Pydantic v2 modelleri.

Bu dosya dondurulmuştur. Alan eklemek ya da ad değiştirmek için Özgür-Claude'a sorun.

Öğrenciye giden yanıt modelleri (`*Response`, `StepPublic`, `ConceptView`, `ConceptChange`,
`LevelSummary`, `LevelView`, `Badge`, `Stats`) şu alanları içermez:
role, option_tags, misconception, score, before, after.
`correct_option` yalnız `AnswerResponse` içindedir.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

# ---------------------------------------------------------------- temel tipler

UserRole = Literal["student", "jury", "stage", "demo_copy", "admin"]
USER_ROLES: tuple[str, ...] = ("student", "jury", "stage", "demo_copy", "admin")
TRACE_ROLES: frozenset[str] = frozenset({"jury", "stage", "demo_copy", "admin"})

LeafLevel = Literal[0, 1, 2, 3]
ConceptStatus = Literal["unseen", "learning", "review"]
MisconceptionStatus = Literal["suspected", "confirmed", "resolved", "parked"]
StepRole = Literal["misconception", "backstep", "new", "review"]  # yalnız sunucuda
Side = Literal["left", "center", "right"]
StepStatus = Literal["generating", "ready", "fallback"]
CourseStatus = Literal["placement", "active"]
LevelStatus = Literal["active", "done"]
OptionId = Literal["1", "2", "3", "4"]
TraceKind = Literal[
    "plan", "tool_call", "tool_result", "draft", "reject", "accept", "fallback", "error", "info"
]
ChangeStatus = Literal["grew", "steady", "solid"]
AvatarKey = str  # değeri catalog.AVATARS içinde olmalı; sunucu denetler


def leaf_level(status: str, score: int) -> int:
    """Kavramın yaprak sayısı (0-3). Puanın öğrenciye görünen tek karşılığı.

    görülmedi -> 0, 40'ın altı -> 1, 40-79 -> 2, 80 ve üstü -> 3.
    """
    if status == "unseen":
        return 0
    if score < 40:
        return 1
    if score < 80:
        return 2
    return 3


class Strict(BaseModel):
    """Bilinmeyen alan 422 döner."""

    model_config = ConfigDict(extra="forbid")


# ---------------------------------------------------------------- istekler

class LoginRequest(Strict):
    username: str = Field(min_length=1, max_length=32)
    password: str = Field(min_length=1, max_length=128)


class DemoRequest(Strict):
    # admin burada yoktur: /auth/demo ile admin istenince 422.
    kind: Literal["jury", "ayse", "mehmet"]


class CourseRequest(Strict):
    topic: str = Field(min_length=1, max_length=200)
    step_count: Literal[2, 3, 4] = 2


class PlacementAnswer(Strict):
    item_id: str = Field(min_length=1, max_length=64)
    option: Optional[OptionId] = None  # None = "Bilmiyorum"


class PlacementRequest(Strict):
    answers: list[PlacementAnswer] = Field(min_length=1, max_length=8)


class AnswerRequest(Strict):
    option: Optional[OptionId] = None  # None = "Bilmiyorum"
    request_id: str = Field(min_length=8, max_length=64)
    duration_ms: int = Field(default=0, ge=0, le=86_400_000)


class ProfilePatch(Strict):
    display_name: Optional[str] = Field(default=None, min_length=2, max_length=24)
    avatar: Optional[str] = Field(default=None, max_length=32)


# ---------------------------------------------------------------- harita ve öğrenci modeli

class ConceptNode(Strict):
    key: str
    name: str
    description: str = ""
    prerequisites: list[str] = Field(default_factory=list)
    misconception_tags: list[str] = Field(default_factory=list)


class Graph(Strict):
    topic: str
    supported: bool
    concepts: list[ConceptNode]  # harita sırası


class Mastery(Strict):
    concept_key: str
    status: ConceptStatus = "unseen"
    score: int = Field(default=0, ge=0, le=100)  # yalnız sunucuda
    interval: int = 1
    next_review_level: int = 0
    fail_streak: int = 0


class MisconceptionState(Strict):
    concept_key: str
    tag: str
    evidence_count: int = 0
    status: MisconceptionStatus = "suspected"
    targeted_levels: int = 0


class LearnerState(Strict):
    graph: Graph
    mastery: dict[str, Mastery]
    misconceptions: list[MisconceptionState] = Field(default_factory=list)
    seq: int = 0  # son açılan level'ın sırası
    recent_contexts: list[str] = Field(default_factory=list)


class PlacementResult(Strict):
    concept_key: str
    correct: bool
    misconception: Optional[str] = None  # yalnız sunucuda


class PlanStep(Strict):
    idx: int = Field(ge=0)
    role: StepRole  # yalnız sunucuda
    concept_key: str
    difficulty: Literal[1, 2, 3] = 1
    target_misconception: Optional[str] = None
    avoid_contexts: list[str] = Field(default_factory=list)


class LevelPlan(Strict):
    seq: int = Field(ge=1)
    steps: list[PlanStep] = Field(min_length=1)
    side: Side
    note: str
    reason: str  # Türkçe, somut. Yalnız Motor Odası


class Evaluation(Strict):
    correct: bool
    gave_up: bool = False  # "Bilmiyorum"
    hint_used: bool = False
    misconception: Optional[str] = None  # yalnız sunucuda
    xp: int = 0
    score_delta: int = 0  # yalnız sunucuda


# ---------------------------------------------------------------- adım içeriği

class Option(Strict):
    id: OptionId
    text: str = Field(max_length=60)


class MisconceptionVariant(Strict):
    tag: str
    code: str  # yanılgıyı taşıyan öğrencinin zihnindeki kod


class StepDraft(Strict):
    """Designer'ın yazdığı taslak. Şıklar Verifier'da gerçek çıktılardan üretilir."""

    concept_key: str
    context: str = Field(max_length=80)
    question: str = Field(max_length=300)
    code: str = Field(max_length=600)
    variants: list[MisconceptionVariant] = Field(min_length=2, max_length=5)
    hint: str = Field(max_length=300)
    explanation: str = Field(max_length=600)
    opening_card: Optional[str] = Field(default=None, max_length=300)


class RunResult(Strict):
    ok: bool
    stdout: str = ""
    error: Optional[str] = None
    timed_out: bool = False
    duration_ms: int = 0


class VerifiedStep(Strict):
    """Verifier'dan geçmiş adım. Sunucu bunu StepPublic ve StepSecret diye ayırır."""

    concept_key: str
    context: str
    question: str
    code: str
    options: list[Option] = Field(min_length=3, max_length=4)
    correct_option: OptionId
    option_tags: dict[str, Optional[str]]  # şık -> etiket, doğru şıkta None
    output: str
    hint: str
    explanation: str
    opening_card: Optional[str] = None
    prepared: bool = False  # yedek ya da önceden üretilmiş: "hazır soru" etiketi


class CheckResult(Strict):
    ok: bool
    reasons: list[str] = Field(default_factory=list)  # Türkçe, düzeltilebilir
    step: Optional[VerifiedStep] = None


class DesignResult(Strict):
    step: Optional[VerifiedStep] = None  # LLM hatasında None
    attempts: int = 0
    llm_calls: int = 0
    reason: Optional[str] = None


class StepSecret(Strict):
    """Yalnız sunucuda durur, cevaptan önce tarayıcıya gitmez."""

    correct_option: OptionId
    option_tags: dict[str, Optional[str]]
    output: str
    hint: str
    explanation: str


class StepPublic(Strict):
    """Tarayıcıya giden adım. Hazırlanırken içerik alanları boştur."""

    id: str
    idx: int
    status: StepStatus
    concept_name: str
    prepared: bool = False
    question: Optional[str] = None
    code: Optional[str] = None
    options: list[Option] = Field(default_factory=list)
    opening_card: Optional[str] = None
    has_hint: bool = False
    hint_opened: bool = False
    answered: bool = False
    chosen_option: Optional[OptionId] = None
    answered_correct: Optional[bool] = None


# ---------------------------------------------------------------- iz

class TraceEvent(Strict):
    """Designer ve orchestrator'ın emit() ile yaydığı olay."""

    kind: TraceKind
    text: str
    payload: Optional[dict[str, Any]] = None
    sensitive: bool = False  # kod çıktısı ya da cevap içeriyorsa True


class TraceItem(Strict):
    id: str
    level_id: Optional[str] = None
    step_id: Optional[str] = None
    kind: TraceKind
    text: str
    payload: Optional[dict[str, Any]] = None  # hidden iken None
    sensitive: bool
    hidden: bool = False  # cevaplanmamış adımın hassas izi
    created_at: datetime


# ---------------------------------------------------------------- görünümler

class ConceptView(Strict):
    key: str
    name: str
    leaf_level: LeafLevel


class ConceptChange(Strict):
    concept_key: str
    concept_name: str
    leaf_before: LeafLevel
    leaf_after: LeafLevel
    status: ChangeStatus  # grew: arttı, steady: aynı ya da azaldı, solid: 3'tü 3 kaldı


class Badge(Strict):
    key: str
    name: str
    description: str
    earned: bool
    earned_at: Optional[datetime] = None


class LevelSummary(Strict):
    level_id: str
    seq: int
    correct_count: int
    step_count: int
    xp_earned: int
    concept_changes: list[ConceptChange]
    new_badges: list[Badge] = Field(default_factory=list)


class LevelView(Strict):
    id: str
    seq: int
    title: str
    side: Side
    note: str
    status: LevelStatus
    generating: bool = False  # adımlarından biri hâlâ hazırlanıyor
    correct_count: int = 0
    step_count: int = 0
    xp_earned: int = 0
    finished_at: Optional[datetime] = None


class PlacementItemPublic(Strict):
    id: str
    concept_name: str
    question: str
    code: str
    options: list[Option]
    prepared: bool = True  # "AI ile önceden üretildi"


class Stats(Strict):
    levels_done: int = 0
    answered: int = 0
    correct: int = 0
    duration_ms: int = 0
    xp: int = 0
    streak_days: int = 0
    concepts_seen: int = 0
    concepts_total: int = 0
    concepts: list[ConceptView] = Field(default_factory=list)


# ---------------------------------------------------------------- yanıtlar

class SessionResponse(Strict):
    token: str
    display_name: str
    avatar: str
    course_id: Optional[str] = None
    can_view_trace: bool


class StateResponse(Strict):
    course_id: str
    topic: str
    supported: bool
    status: CourseStatus
    step_count: int
    xp: int
    placement: list[PlacementItemPublic] = Field(default_factory=list)
    levels: list[LevelView] = Field(default_factory=list)  # eskiden yeniye
    current_level_id: Optional[str] = None
    steps: list[StepPublic] = Field(default_factory=list)  # aktif level'ın adımları
    concepts: list[ConceptView] = Field(default_factory=list)
    can_view_trace: bool


class HintResponse(Strict):
    step_id: str
    hint: str


class AnswerResponse(Strict):
    step_id: str
    chosen_option: Optional[OptionId]
    correct: bool
    gave_up: bool
    correct_option: OptionId
    output: str
    explanation: str
    xp: int
    next_step_id: Optional[str] = None
    level_done: bool = False
    summary: Optional[LevelSummary] = None
    new_badges: list[Badge] = Field(default_factory=list)


class ProfileResponse(Strict):
    username: str
    display_name: str
    avatar: str
    goal: Optional[str] = None  # aktif kursun konusu
    stats: Stats
    badges: list[Badge]
    can_view_trace: bool


class HealthResponse(Strict):
    api: str
    db: str
    runner: str


class ErrorResponse(Strict):
    detail: str


# ---------------------------------------------------------------- geçmiş (yalnız sunucuda)

class AttemptRecord(Strict):
    step_id: str
    concept_key: str
    correct: bool
    hint_used: bool
    xp: int
    duration_ms: int
    placement: bool = False
    created_at: datetime


class LevelRecord(Strict):
    seq: int
    status: LevelStatus
    finished_at: Optional[datetime] = None


class ConceptRecord(Strict):
    key: str
    name: str
    status: ConceptStatus
    score: int  # yalnız sunucuda; Stats'a leaf_level olarak geçer


class History(Strict):
    """load_history(session, user) çıktısı: stats.py'nin tek girdisi."""

    attempts: list[AttemptRecord] = Field(default_factory=list)  # zaman sırasıyla
    levels: list[LevelRecord] = Field(default_factory=list)
    concepts: list[ConceptRecord] = Field(default_factory=list)
    hints_opened: int = 0
