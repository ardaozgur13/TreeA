// contracts/schemas.py karşılığı. Yalnız arayüzün gördüğü modeller burada.
// Sunucu içindeki modeller (Mastery, PlanStep, StepSecret, ...) tarayıcıya hiç gelmez, buraya yazılmaz.

export type LeafLevel = 0 | 1 | 2 | 3
export type ConceptStatus = 'unseen' | 'learning' | 'review'
export type Side = 'left' | 'center' | 'right'
export type StepStatus = 'generating' | 'ready' | 'fallback'

// ---------- istekler
export interface LoginRequest {
  username: string
  password: string
}
export interface DemoRequest {
  template: 'jury' | 'ayse' | 'mehmet'
  /** Ortak demo şifresi; sunucudaki DEMO_PASSWORD ile karşılaştırılır. */
  password?: string
}
export interface CourseRequest {
  topic: string
  step_count: 2 | 3 | 4
}
export interface PlacementAnswer {
  id: string
  answer_option: string | null // null: Bilmiyorum
}
export interface PlacementRequest {
  answers: PlacementAnswer[]
}
export interface AnswerRequest {
  answer_option: string | null // null: Bilmiyorum
  duration_ms: number
  request_id: string
}
export interface ProfilePatch {
  display_name?: string
  avatar?: string
}

// ---------- adım ve görünümler
export interface Option {
  id: string
  text: string
}

/** Öğrenciye giden tek adım biçimi. Rol, kavram ve etiket burada yok. */
export interface StepPublic {
  type: 'predict_output'
  intro_card: string | null
  prompt: string
  code: string
  options: Option[]
}

export interface StepSlot {
  id: string
  idx: number
  status: StepStatus
  answered: boolean
  hint_opened: boolean
  step: StepPublic | null // generating iken null
}

export interface PlacementQuestion {
  id: string
  step: StepPublic
  note: string // "AI ile önceden üretildi"
}

export interface ConceptView {
  key: string
  name: string
  status: ConceptStatus
  leaf_level: LeafLevel
  prerequisites: string[]
}

export interface LevelNode {
  seq: number
  title: string
  note: string
  status: 'done' | 'active'
  side: Side
  step_count: number
  correct: number
  xp_earned: number
}

export interface ConceptChange {
  concept_name: string
  leaf_before: LeafLevel
  leaf_after: LeafLevel
  status: ConceptStatus
}

export interface LevelSummary {
  title: string
  xp_earned: number
  correct: number
  total: number
  concept_changes: ConceptChange[]
  next_hint: string
}

export interface Badge {
  key: string
  name: string
  condition: string
  earned: boolean
  progress: number
  target: number
}

export interface Stats {
  levels_done: number
  answered: number
  correct: number
  seconds: number
  streak_days: number
  xp: number
  concepts_seen: number
  concepts_total: number
}

export interface TraceItem {
  id: number
  level_seq: number | null
  kind: string
  text: string
  payload: Record<string, unknown> | null // gizliyse null
  hidden: boolean
  created_at: string
}

// ---------- yanıtlar
export interface SessionResponse {
  token: string
  display_name: string
  label: string | null // "demo kopyası" gibi; üst çubukta görünür
  active_course_id: string | null
  can_view_trace: boolean
}

export interface StateResponse {
  course_id: string
  topic: string
  supported: boolean
  status: 'placement' | 'active'
  display_name: string
  avatar: string
  label: string | null
  can_view_trace: boolean
  xp: number
  concepts: ConceptView[]
  placement: PlacementQuestion[]
  levels: LevelNode[]
  active_steps: StepSlot[]
}

export interface HintResponse {
  hint: string
}

export interface AnswerResponse {
  correct: boolean
  correct_option: string
  explanation: string
  xp: number
  level_complete: boolean
  summary: LevelSummary | null
  new_badges: Badge[]
}

export interface ProfileResponse {
  display_name: string
  avatar: string
  goal: string | null
  step_count: number | null
  stats: Stats
  concepts: ConceptView[]
  badges: Badge[]
  can_view_trace: boolean
}

export interface ErrorResponse {
  detail: string
}
