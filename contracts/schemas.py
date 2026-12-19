"""TreeWay ortak sözleşmesi. Değişiklik üç kişinin onayıyla, yalnız Özgür-Claude tarafından yapılır."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Role = Literal["misconception", "step_back", "new", "review"]
ConceptStatus = Literal["unseen", "learning", "review"]
TagStatus = Literal["suspected", "confirmed", "resolved", "parked"]
Side = Literal["left", "center", "right"]
StepStatus = Literal["generating", "ready", "fallback"]

# Hesap rolü yalnız sunucuda durur. Yanıtlarda "role" alanı YOKTUR; arayüz can_view_trace alanına bakar.
UserRole = Literal["student", "jury", "stage", "demo_copy", "admin"]
TRACE_ROLES: frozenset[str] = frozenset({"jury", "stage", "demo_copy", "admin"})

# Öğrenciye puan yerine giden yaprak doluluğu.
LeafLevel = Literal[0, 1, 2, 3]


def leaf_level(status: ConceptStatus, score: int | None) -> LeafLevel:
    """Puandan yaprak. Tek kaynak burasıdır; state, answer ve profile aynı fonksiyonu kullanır."""
    if status == "unseen" or score is None:
        return 0
    if score < 40:
        return 1
    return 2 if score < 80 else 3


# ---------- Öğrenci modeli ve plan (yalnız sunucu içinde) ----------
class Concept(BaseModel):
    key: str
    name: str
    description: str = ""
    prerequisites: list[str] = []
    order_index: int
    misconception_tags: list[str] = []


class Graph(BaseModel):
    topic: str
    supported: bool  # False: yalnız harita gösterilir, level üretilmez
    concepts: list[Concept]


class Mastery(BaseModel):
    concept: str
    status: ConceptStatus = "unseen"
    score: int | None = None  # 0-100, unseen iken None
    interval: int = 1
    next_review_level: int | None = None
    fail_streak: int = 0


class Misconception(BaseModel):
    concept: str
    tag: str
    evidence_count: int = 0
    status: TagStatus = "suspected"
    targeted_levels: int = 0


class LevelResult(BaseModel):
    concept: str
    correct: bool


class LearnerState(BaseModel):
    graph: Graph
    mastery: list[Mastery]
    misconceptions: list[Misconception] = []
    current_level: list[LevelResult] = []  # açık level'da şu ana kadar cevaplananlar
    recent_contexts: list[str] = []  # son 6 adımın bağlamı; aynısı yazılmasın


class PlanStep(BaseModel):
    idx: int
    role: Role
    concept: str
    difficulty: Literal[1, 2, 3]
    target_misconception: str | None = None
    needs_intro: bool = False  # yalnız confirmed yanılgıda True


class LevelPlan(BaseModel):
    seq: int
    steps: list[PlanStep]
    reason: str  # Motor Odası'nda görünen Türkçe gerekçe
    safe: bool = False
    side: Side = "center"  # ağaçtaki yön, bkz. bölüm 3.3
    note: str = ""  # "yeni kavram" / "yeni örneklerle" / "tekrar"


class PlacementResult(BaseModel):
    concept: str
    correct: bool


# ---------- Adım üretimi (yalnız sunucu içinde) ----------
class Variant(BaseModel):
    tag: str
    belief: str
    code: str


class StepDraft(BaseModel):
    idx: int
    role: Role
    concept: str
    difficulty: Literal[1, 2, 3]
    target_misconception: str | None = None
    context: str
    intro_card: str | None = None
    prompt: str
    code: str
    misconception_variants: list[Variant]
    hint: str
    explanation: str


class Option(BaseModel):
    id: str
    text: str


class StepPublic(BaseModel):
    """Öğrenciye giden tek adım biçimi. role, concept ve etiket BURAYA EKLENMEZ."""
    type: Literal["predict_output"] = "predict_output"
    intro_card: str | None = None
    prompt: str
    code: str
    options: list[Option]


class StepSecret(BaseModel):
    correct_option: str
    option_tags: dict[str, str | None]
    hint: str
    explanation: str


class VerifiedStep(BaseModel):
    public: StepPublic
    secret: StepSecret


class CheckResult(BaseModel):
    ok: bool
    reasons: list[str] = []
    step: VerifiedStep | None = None


class RunResult(BaseModel):
    ok: bool
    stdout: str = ""
    error: str = ""
    timed_out: bool = False
    truncated: bool = False


class TraceEvent(BaseModel):
    kind: Literal["plan", "safe_plan", "design", "tool_call", "run", "reject",
                  "revise", "accept", "evidence", "update", "fallback"]
    text: str
    payload: dict = {}
    sensitive: bool = False  # True: adım cevaplanana kadar payload gizlenir


class DesignResult(BaseModel):
    step: VerifiedStep | None = None  # None: 3 denemede geçemedi, yedek adım kullanılır
    context: str = ""
    attempts: int = 0


class Evaluation(BaseModel):
    correct: bool
    dont_know: bool = False
    misconception_tag: str | None = None
    score_delta: int
    xp: int


# ---------- İstatistik ve rozet ----------
class AttemptView(BaseModel):
    concept: str
    correct: bool
    hint_used: bool
    xp: int
    duration_ms: int
    created_at: datetime


class History(BaseModel):
    attempts: list[AttemptView] = []
    level_finished_at: list[datetime] = []
    concepts_seen: int = 0
    concepts_total: int = 0


class Stats(BaseModel):
    levels_done: int
    answered: int
    correct: int
    seconds: int
    streak_days: int
    xp: int
    concepts_seen: int
    concepts_total: int


class Badge(BaseModel):
    key: str
    name: str
    condition: str
    earned: bool
    progress: int
    target: int


# ---------- HTTP istek ve yanıtları ----------
class Request(BaseModel):
    """Dışarıdan gelen her istek. Bilinmeyen alan 422 döner."""
    model_config = ConfigDict(extra="forbid")


class LoginRequest(Request):
    username: str = Field(min_length=1, max_length=40)
    password: str = Field(min_length=1, max_length=72)  # bcrypt sınırı 72 bayt


class DemoRequest(Request):
    template: Literal["jury", "ayse", "mehmet"]


class SessionResponse(BaseModel):
    token: str
    display_name: str
    label: str | None = None  # "demo kopyası" gibi; üst çubukta görünür
    active_course_id: str | None = None
    can_view_trace: bool = False  # Motor Odası; True yalnız TRACE_ROLES için


class CourseRequest(Request):
    topic: str = Field(min_length=2, max_length=200)
    step_count: Literal[2, 3, 4] = 2


class PlacementQuestion(BaseModel):
    id: str
    step: StepPublic
    note: str = "AI ile önceden üretildi"


class PlacementAnswer(Request):
    id: str = Field(max_length=64)
    answer_option: str | None = Field(default=None, max_length=16)  # None: Bilmiyorum


class PlacementRequest(Request):
    answers: list[PlacementAnswer] = Field(max_length=8)


class ConceptView(BaseModel):
    """Öğrenciye giden kavram durumu. Puan BURAYA EKLENMEZ."""
    key: str
    name: str
    status: ConceptStatus
    leaf_level: LeafLevel
    prerequisites: list[str] = []


class LevelNode(BaseModel):
    """Ağaçtaki bir düğüm."""
    seq: int
    title: str
    note: str
    status: Literal["done", "active"]
    side: Side
    step_count: int
    correct: int = 0
    xp_earned: int = 0


class StepSlot(BaseModel):
    id: str
    idx: int
    status: StepStatus
    answered: bool = False
    hint_opened: bool = False
    step: StepPublic | None = None  # generating iken None


class StateResponse(BaseModel):
    course_id: str
    topic: str
    supported: bool
    status: Literal["placement", "active"]
    display_name: str
    avatar: str
    label: str | None = None
    can_view_trace: bool = False
    xp: int
    concepts: list[ConceptView]
    placement: list[PlacementQuestion] = []
    levels: list[LevelNode] = []
    active_steps: list[StepSlot] = []


class HintResponse(BaseModel):
    hint: str


class AnswerRequest(Request):
    answer_option: str | None = Field(default=None, max_length=16)  # None: Bilmiyorum
    duration_ms: int = Field(ge=0)
    request_id: str = Field(min_length=8, max_length=64)


class ConceptChange(BaseModel):
    """Level'da sorulan bir kavram. leaf_before level başındaki, leaf_after level sonundaki yaprak."""
    concept_name: str
    leaf_before: LeafLevel
    leaf_after: LeafLevel
    status: ConceptStatus


class LevelSummary(BaseModel):
    title: str
    xp_earned: int
    correct: int
    total: int
    concept_changes: list[ConceptChange]
    next_hint: str  # "Sıradaki dalın yeni örneklerle geliyor." gibi


class AnswerResponse(BaseModel):
    correct: bool
    correct_option: str
    explanation: str
    xp: int
    level_complete: bool
    summary: LevelSummary | None = None
    new_badges: list[Badge] = []


class ProfileResponse(BaseModel):
    display_name: str
    avatar: str
    goal: str | None = None
    step_count: int | None = None
    stats: Stats
    concepts: list[ConceptView]
    badges: list[Badge]
    can_view_trace: bool = False


class ProfilePatch(Request):
    display_name: str | None = Field(default=None, min_length=2, max_length=24)
    avatar: str | None = Field(default=None, max_length=20)  # yalnız catalog.AVATARS


class TraceItem(BaseModel):
    """Yalnız TRACE_ROLES görür. payload puan ve etiket içerebilir."""
    id: int
    level_seq: int | None = None
    kind: str
    text: str
    payload: dict | None = None  # gizliyse None
    hidden: bool = False
    created_at: datetime
