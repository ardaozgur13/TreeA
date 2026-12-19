// contracts/schemas.py karşılığı. Yalnız arayüzün gördüğü modeller burada.
// Sunucu içindeki modeller (Mastery, PlanStep, StepSecret, ...) tarayıcıya hiç gelmez, buraya yazılmaz.

export type LeafLevel = 0 | 1 | 2 | 3
export type Side = 'left' | 'center' | 'right'
export type StepStatus = 'generating' | 'ready' | 'fallback'
export type CourseStatus = 'placement' | 'active'
export type LevelStatus = 'active' | 'done'
export type OptionId = '1' | '2' | '3' | '4'
export type ChangeStatus = 'grew' | 'steady' | 'solid'
export type TraceKind =
  | 'plan'
  | 'tool_call'
  | 'tool_result'
  | 'draft'
  | 'reject'
  | 'accept'
  | 'fallback'
  | 'error'
  | 'info'

// ---------- istekler
export interface LoginRequest {
  username: string
  password: string
}
export interface DemoRequest {
  kind: 'jury' | 'ayse' | 'mehmet'
}
export interface CourseRequest {
  topic: string
  step_count: 2 | 3 | 4
}
export interface PlacementAnswer {
  item_id: string
  option: OptionId | null
}
export interface PlacementRequest {
  answers: PlacementAnswer[]
}
export interface AnswerRequest {
  option: OptionId | null
  request_id: string
  duration_ms: number
}
export interface ProfilePatch {
  display_name?: string
  avatar?: string
}

// ---------- adım ve görünümler
export interface Option {
  id: OptionId
  text: string
}

export interface StepPublic {
  id: string
  idx: number
  status: StepStatus
  concept_name: string
  prepared: boolean
  question: string | null
  code: string | null
  options: Option[]
  opening_card: string | null
  has_hint: boolean
  hint_opened: boolean
  answered: boolean
  chosen_option: OptionId | null
  answered_correct: boolean | null
}

export interface TraceItem {
  id: string
  level_id: string | null
  step_id: string | null
  kind: TraceKind
  text: string
  payload: Record<string, unknown> | null
  sensitive: boolean
  hidden: boolean
  created_at: string
}

export interface ConceptView {
  key: string
  name: string
  leaf_level: LeafLevel
}

export interface ConceptChange {
  concept_key: string
  concept_name: string
  leaf_before: LeafLevel
  leaf_after: LeafLevel
  status: ChangeStatus
}

export interface Badge {
  key: string
  name: string
  description: string
  earned: boolean
  earned_at: string | null
}

export interface LevelSummary {
  level_id: string
  seq: number
  correct_count: number
  step_count: number
  xp_earned: number
  concept_changes: ConceptChange[]
  new_badges: Badge[]
}

export interface LevelView {
  id: string
  seq: number
  title: string
  side: Side
  note: string
  status: LevelStatus
  generating: boolean
  correct_count: number
  step_count: number
  xp_earned: number
  finished_at: string | null
}

export interface PlacementItemPublic {
  id: string
  concept_name: string
  question: string
  code: string
  options: Option[]
  prepared: boolean
}

export interface Stats {
  levels_done: number
  answered: number
  correct: number
  duration_ms: number
  xp: number
  streak_days: number
  concepts_seen: number
  concepts_total: number
  concepts: ConceptView[]
}

// ---------- yanıtlar
export interface SessionResponse {
  token: string
  display_name: string
  avatar: string
  course_id: string | null
  can_view_trace: boolean
}

export interface StateResponse {
  course_id: string
  topic: string
  supported: boolean
  status: CourseStatus
  step_count: number
  xp: number
  placement: PlacementItemPublic[]
  levels: LevelView[] // eskiden yeniye
  current_level_id: string | null
  steps: StepPublic[] // aktif level'ın adımları
  concepts: ConceptView[]
  can_view_trace: boolean
}

export interface HintResponse {
  step_id: string
  hint: string
}

export interface AnswerResponse {
  step_id: string
  chosen_option: OptionId | null
  correct: boolean
  gave_up: boolean
  correct_option: OptionId
  output: string
  explanation: string
  xp: number
  next_step_id: string | null
  level_done: boolean
  summary: LevelSummary | null
  new_badges: Badge[]
}

export interface ProfileResponse {
  username: string
  display_name: string
  avatar: string
  goal: string | null
  stats: Stats
  badges: Badge[]
  can_view_trace: boolean
}

export interface HealthResponse {
  api: string
  db: string
  runner: string
}

export interface ErrorResponse {
  detail: string
}
