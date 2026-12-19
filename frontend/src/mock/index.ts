// Sahte API: yalnız VITE_MOCK=1 ile geliştirmede ve testte çalışır, canlı derlemeye girmez.
// Veriler contracts/examples klasöründen gelir; küçük bir bellek içi durum level akışını taklit eder.
// Doğru şık yalnız burada, sahte sunucunun içinde bilinir; arayüz onu yalnız cevap yanıtından öğrenir.
import answerJson from '@contracts/examples/answer_response.json'
import profileJson from '@contracts/examples/profile.json'
import sessionJson from '@contracts/examples/session.json'
import stateJson from '@contracts/examples/state.json'
import traceJson from '@contracts/examples/trace.json'
import type {
  AnswerRequest,
  AnswerResponse,
  LevelSummary,
  PlacementQuestion,
  ProfileResponse,
  SessionResponse,
  StateResponse,
  StepPublic,
  StepSlot,
  TraceItem,
} from '../types'

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T

type Persona = 'jury' | 'student' | 'new'

interface World {
  persona: Persona
  state: StateResponse | null
  profile: ProfileResponse
  answered: Record<string, AnswerResponse>
  levelStart: { correct: number; xp: number }
  generatingUntil: number
}

const WORLD_KEY = 'tw_mock_world'
const FORBIDDEN = { detail: 'Bu bölüm yalnızca jüri ve ekip içindir.' }
// Örnek state'teki iki adımın içeriği; yeni adımlar bunlardan üretilir.
const TEMPLATES: StepPublic[] = (stateJson as StateResponse).active_steps.map((s) => s.step!).filter(Boolean)
const CORRECT = 'o2' // örneklerde doğru şık o2 (answer_response.json); yalnız sahte sunucuda

function baseState(persona: Persona): StateResponse {
  const s = clone(stateJson) as StateResponse
  s.can_view_trace = persona !== 'student'
  s.label = persona === 'student' ? null : s.label
  return s
}

function freshWorld(persona: Persona): World {
  const profile = clone(profileJson) as ProfileResponse
  profile.can_view_trace = persona !== 'student'
  if (persona === 'new') {
    profile.stats = { ...profile.stats, levels_done: 0, answered: 0, correct: 0, seconds: 0, streak_days: 0, xp: 0, concepts_seen: 0 }
    profile.badges = profile.badges.map((b) => ({ ...b, earned: false, progress: 0 }))
    profile.concepts = profile.concepts.map((c) => ({ ...c, status: 'unseen', leaf_level: 0 }))
    profile.goal = null
  }
  const state = persona === 'new' ? null : baseState(persona)
  const active = state?.levels.find((l) => l.status === 'active')
  return { persona, state, profile, answered: {}, levelStart: { correct: active?.correct ?? 0, xp: active?.xp_earned ?? 0 }, generatingUntil: 0 }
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
  return new Response(body === null ? '' : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))
const canTrace = (w: World) => w.persona !== 'student'

function session(w: World): SessionResponse {
  const s = clone(sessionJson) as SessionResponse
  s.can_view_trace = canTrace(w)
  s.active_course_id = w.state?.course_id ?? null
  if (w.persona === 'student') {
    s.display_name = 'Deniz'
    s.label = null
  }
  if (w.persona === 'new') {
    s.display_name = 'Jüri'
    s.label = null
  }
  return s
}

function placementQuestions(): PlacementQuestion[] {
  return ['p1', 'p2', 'p3', 'p4'].map((id, i) => ({ id, step: clone(TEMPLATES[i % TEMPLATES.length]), note: 'AI ile önceden üretildi' }))
}

/** Bekleyen üretimi süresi dolunca hazır yapar (2 saniyede bir sorulan state taklidi). */
function tick(w: World): void {
  if (!w.state || !w.generatingUntil || Date.now() < w.generatingUntil) return
  w.state.active_steps = w.state.active_steps.map((s, i) =>
    s.status === 'generating' ? { ...s, status: 'ready', step: clone(TEMPLATES[(i + 1) % TEMPLATES.length]) } : s,
  )
  w.generatingUntil = 0
}

function openLevel(w: World): void {
  const st = w.state!
  const seq = st.levels.length + 1
  st.levels.push({
    seq,
    title: `Level ${seq}: Fonksiyonlar`,
    note: 'yeni örneklerle',
    status: 'active',
    side: seq % 2 === 1 ? 'left' : 'right',
    step_count: 2,
    correct: 0,
    xp_earned: 0,
  })
  const slots: StepSlot[] = [
    { id: `st_m${seq}_1`, idx: 1, status: 'generating', answered: false, hint_opened: false, step: null },
    { id: `st_m${seq}_2`, idx: 2, status: 'fallback', answered: false, hint_opened: false, step: clone(TEMPLATES[0]) },
  ]
  st.active_steps = slots
  w.levelStart = { correct: 0, xp: 0 }
  w.generatingUntil = Date.now() + 4000
}

export async function mockFetch(url: string, init: RequestInit = {}): Promise<Response> {
  await delay(200)
  const method = (init.method ?? 'GET').toUpperCase()
  const path = url.replace(/^\/api/, '').split('?')[0]
  const body = typeof init.body === 'string' && init.body ? JSON.parse(init.body) : {}
  const auth = new Headers(init.headers).get('Authorization')
  let w = load()

  if (path === '/health') return respond(200, { api: 'ok', db: 'ok', runner: 'ok' })

  if (path === '/auth/demo' && method === 'POST') {
    if (!['jury', 'ayse', 'mehmet'].includes(body.template)) return respond(422, { detail: 'Geçersiz istek.' })
    if (!body.password) return respond(401, { detail: 'Şifre doğru değil. Yeniden dene.' })
    w = freshWorld(body.template === 'jury' ? 'new' : 'jury')
    save(w)
    return respond(200, session(w))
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
    const st = baseState(w.persona)
    st.course_id = `c_m${Date.now().toString(36)}`
    st.topic = body.topic ?? st.topic
    st.status = 'placement'
    st.xp = 0
    st.levels = []
    st.active_steps = []
    st.concepts = st.concepts.map((c) => ({ ...c, status: 'unseen', leaf_level: 0 }))
    st.placement = placementQuestions()
    w.state = st
    save(w)
    return respond(200, st)
  }

  const placement = path.match(/^\/courses\/([^/]+)\/placement$/)
  if (placement && method === 'POST') {
    if (!w.state) return respond(404, { detail: 'Kurs bulunamadı.' })
    w.state.status = 'active'
    w.state.placement = []
    w.state.concepts = w.state.concepts.map((c, i) => (i < 3 ? { ...c, status: 'learning', leaf_level: 2 } : c))
    openLevel(w)
    save(w)
    return respond(200, w.state)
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
    const slot = w.state?.active_steps.find((s) => s.id === hint[1])
    if (!slot) return respond(404, { detail: 'Adım bulunamadı.' })
    slot.hint_opened = true
    save(w)
    return respond(200, { hint: 'Varsayılan değer olan liste ne zaman oluşturuluyor: fonksiyon tanımlanırken mi, her çağrıda mı?' })
  }

  const answer = path.match(/^\/steps\/([^/]+)\/answer$/)
  if (answer && method === 'POST') {
    const req = body as AnswerRequest
    const prior = w.answered[req.request_id]
    if (prior) return respond(200, prior)
    const st = w.state
    const slot = st?.active_steps.find((s) => s.id === answer[1])
    if (!st || !slot) return respond(404, { detail: 'Adım bulunamadı.' })
    if (slot.answered) return respond(409, { detail: 'Bu soru zaten cevaplandı.' })
    if (slot.status === 'generating') return respond(409, { detail: 'Soru henüz hazır değil.' })

    const correct = req.answer_option === CORRECT
    const xp = correct ? (slot.hint_opened ? 5 : 10) : 0
    slot.answered = true
    st.xp += xp
    const level = st.levels.find((l) => l.status === 'active')!
    level.xp_earned += xp
    if (correct) level.correct += 1
    const last = st.active_steps.every((s) => s.answered)
    const template = clone(answerJson) as AnswerResponse
    let summary: LevelSummary | null = null
    if (last) {
      summary = { ...template.summary!, title: level.title, xp_earned: level.xp_earned, correct: level.correct, total: level.step_count }
      level.status = 'done'
    }
    const res: AnswerResponse = {
      correct,
      correct_option: CORRECT,
      explanation: template.explanation,
      xp,
      level_complete: last,
      summary,
      new_badges: last ? template.new_badges : [],
    }
    if (last) openLevel(w)
    w.answered[req.request_id] = res
    save(w)
    return respond(200, res)
  }

  if (path === '/trace' && method === 'GET') {
    if (!canTrace(w)) return respond(403, FORBIDDEN)
    return respond(200, clone(traceJson) as TraceItem[])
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
