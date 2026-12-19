// Sahte API: yalnız VITE_MOCK=1 ile geliştirmede ve testte çalışır, canlı derlemeye girmez.
// Veriler contracts/examples klasöründen gelir; küçük bir bellek içi durum level akışını taklit eder.
import answerJson from '@contracts/examples/answer.json'
import answerEndJson from '@contracts/examples/answer_level_end.json'
import hintJson from '@contracts/examples/hint.json'
import profileJson from '@contracts/examples/profile.json'
import profileEmptyJson from '@contracts/examples/profile_empty.json'
import sessionJson from '@contracts/examples/session.json'
import sessionStudentJson from '@contracts/examples/session_student.json'
import stateJson from '@contracts/examples/state.json'
import stateGeneratingJson from '@contracts/examples/state_generating.json'
import statePlacementJson from '@contracts/examples/state_placement.json'
import traceJson from '@contracts/examples/trace.json'
import forbiddenJson from '@contracts/examples/error_trace_403.json'
import type {
  AnswerRequest,
  AnswerResponse,
  ProfileResponse,
  SessionResponse,
  StateResponse,
  TraceItem,
} from '../types'

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

type Persona = 'jury' | 'student' | 'new'

interface World {
  persona: Persona
  state: StateResponse | null
  profile: ProfileResponse
  answered: Record<string, AnswerResponse>
  generatingUntil: number
}

const WORLD_KEY = 'tw_mock_world'

function freshWorld(persona: Persona): World {
  const base = persona === 'new' ? null : (clone(stateJson) as StateResponse)
  if (base) base.can_view_trace = persona === 'jury'
  const profile = clone(persona === 'new' ? profileEmptyJson : profileJson) as ProfileResponse
  profile.can_view_trace = persona !== 'student'
  return { persona, state: base, profile, answered: {}, generatingUntil: 0 }
}

function load(): World {
  try {
    const raw = sessionStorage.getItem(WORLD_KEY)
    if (raw) return JSON.parse(raw) as World
  } catch {
    /* boş */
  }
  return freshWorld('jury')
}

function save(w: World): void {
  sessionStorage.setItem(WORLD_KEY, JSON.stringify(w))
}

function respond(status: number, body: unknown): Response {
  return new Response(body === null ? '' : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

function canTrace(w: World): boolean {
  return w.persona !== 'student'
}

function session(w: World): SessionResponse {
  const s = clone(w.persona === 'student' ? sessionStudentJson : sessionJson) as SessionResponse
  s.can_view_trace = canTrace(w)
  s.course_id = w.state?.course_id ?? null
  return s
}

/** Bekleyen üretimi süresi dolunca hazır yapar (2 saniyede bir sorulan state taklidi). */
function tick(w: World): void {
  if (!w.state || !w.generatingUntil || Date.now() < w.generatingUntil) return
  const ready = clone(stateJson).steps[1]
  w.state.steps = w.state.steps.map((s, i) =>
    s.status === 'generating'
      ? {
          ...s,
          status: 'ready',
          question: ready.question,
          code: ready.code,
          options: clone(ready.options) as StateResponse['steps'][number]['options'],
          has_hint: true,
          id: s.id || `s-gen-${i}`,
        }
      : s,
  )
  w.state.levels = w.state.levels.map((l) => (l.status === 'active' ? { ...l, generating: false } : l))
  w.generatingUntil = 0
}

function startNextLevel(w: World): void {
  if (!w.state) return
  const st = w.state
  const seq = st.levels.length + 1
  const gen = clone(stateGeneratingJson) as StateResponse
  const levelId = `l-m${seq}`
  st.levels = st.levels.map((l) => (l.status === 'active' ? { ...l, status: 'done', finished_at: new Date().toISOString() } : l))
  st.levels.push({
    ...gen.levels[0],
    id: levelId,
    seq,
    side: seq % 2 === 1 ? 'left' : 'right',
    title: gen.levels[0].title,
  })
  st.current_level_id = levelId
  st.steps = gen.steps.map((s, i) => ({ ...s, id: `s-m${seq}-${i}` }))
  w.generatingUntil = Date.now() + 4000
}

export async function mockFetch(url: string, init: RequestInit = {}): Promise<Response> {
  await delay(250)
  const method = (init.method ?? 'GET').toUpperCase()
  const path = url.replace(/^\/api/, '').split('?')[0]
  const body = typeof init.body === 'string' && init.body ? JSON.parse(init.body) : {}
  const auth = new Headers(init.headers).get('Authorization')
  let w = load()

  if (path === '/health') return respond(200, { api: 'ok', db: 'ok', runner: 'ok' })

  if (path === '/auth/demo' && method === 'POST') {
    w = freshWorld(body.kind === 'jury' ? 'new' : 'jury')
    if (body.kind === 'jury') w.persona = 'jury'
    save(w)
    const s = session(w)
    if (body.kind === 'jury') s.course_id = null
    return respond(200, s)
  }
  if (path === '/auth/login' && method === 'POST') {
    if (!body.username || !body.password) return respond(422, { detail: 'Geçersiz istek.' })
    if (body.password === 'yanlis') return respond(401, { detail: 'Kullanıcı adı ya da şifre hatalı.' })
    w = freshWorld(body.username === 'ogrenci' ? 'student' : 'jury')
    save(w)
    return respond(200, session(w))
  }

  if (!auth) return respond(401, { detail: 'Oturum yok.' })

  if (path === '/courses' && method === 'POST') {
    const st = clone(statePlacementJson) as StateResponse
    st.topic = body.topic ?? st.topic
    st.step_count = body.step_count ?? 2
    st.can_view_trace = canTrace(w)
    w.state = st
    save(w)
    return respond(200, st)
  }

  const placement = path.match(/^\/courses\/([^/]+)\/placement$/)
  if (placement && method === 'POST') {
    const gen = clone(stateGeneratingJson) as StateResponse
    gen.can_view_trace = canTrace(w)
    w.state = gen
    w.generatingUntil = Date.now() + 4000
    save(w)
    return respond(200, gen)
  }

  const statePath = path.match(/^\/courses\/([^/]+)\/state$/)
  if (statePath && method === 'GET') {
    if (!w.state) return respond(404, { detail: 'Kurs bulunamadı.' })
    tick(w)
    save(w)
    return respond(200, w.state)
  }

  const hint = path.match(/^\/steps\/([^/]+)\/hint$/)
  if (hint && method === 'POST') {
    const step = w.state?.steps.find((s) => s.id === hint[1])
    if (step) step.hint_opened = true
    save(w)
    return respond(200, { ...clone(hintJson), step_id: hint[1] })
  }

  const answer = path.match(/^\/steps\/([^/]+)\/answer$/)
  if (answer && method === 'POST') {
    const stepId = answer[1]
    const req = body as AnswerRequest
    const prior = w.answered[req.request_id]
    if (prior) return respond(200, prior)
    const st = w.state
    const step = st?.steps.find((s) => s.id === stepId)
    if (!st || !step) return respond(404, { detail: 'Adım bulunamadı.' })
    if (step.answered) return respond(409, { detail: 'Bu soru zaten cevaplandı.' })
    if (step.status === 'generating') return respond(409, { detail: 'Soru henüz hazır değil.' })

    const isLast = st.steps.every((s) => s.answered || s.id === stepId)
    const template = clone(isLast ? answerEndJson : answerJson) as AnswerResponse
    const correctOption = template.correct_option
    const correct = req.option !== null && req.option === correctOption
    const res: AnswerResponse = {
      ...template,
      step_id: stepId,
      chosen_option: req.option,
      correct,
      gave_up: req.option === null,
      xp: correct ? (step.hint_opened ? 5 : 10) : 0,
      next_step_id: isLast ? null : (st.steps.find((s) => !s.answered && s.id !== stepId)?.id ?? null),
      level_done: isLast,
    }
    step.answered = true
    step.chosen_option = req.option
    step.answered_correct = correct
    st.xp += res.xp
    const active = st.levels.find((l) => l.status === 'active')
    if (active) {
      active.xp_earned += res.xp
      if (correct) active.correct_count += 1
    }
    if (isLast && res.summary) {
      res.summary.level_id = active?.id ?? res.summary.level_id
      res.summary.seq = active?.seq ?? res.summary.seq
      res.summary.correct_count = active?.correct_count ?? res.summary.correct_count
      res.summary.xp_earned = active?.xp_earned ?? res.summary.xp_earned
      startNextLevel(w)
    }
    w.answered[req.request_id] = res
    save(w)
    return respond(200, res)
  }

  if (path === '/trace' && method === 'GET') {
    if (!canTrace(w)) return respond(403, forbiddenJson)
    const items = clone(traceJson) as TraceItem[]
    const answeredIds = new Set(w.state?.steps.filter((s) => s.answered).map((s) => s.id) ?? [])
    return respond(
      200,
      items.map((t) => (t.sensitive && t.step_id && answeredIds.has(t.step_id) ? { ...t, hidden: false, payload: t.payload ?? { cikti: '[1, 2]' } } : t)),
    )
  }

  if (path === '/me/profile' && method === 'GET') return respond(200, w.profile)
  if (path === '/me' && method === 'PATCH') {
    w.profile = { ...w.profile, ...body }
    save(w)
    return respond(200, w.profile)
  }

  return respond(404, { detail: 'Bulunamadı.' })
}

/** Testler için: sahte dünyayı sıfırlar. */
export function resetMock(persona: Persona = 'jury'): void {
  save(freshWorld(persona))
}
