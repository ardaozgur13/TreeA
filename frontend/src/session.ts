// Oturum yalnız sessionStorage'da durur: aynı tarayıcıda iki sekme iki ayrı hesapla çalışır.
// Token adrese, loga ya da localStorage'a yazılmaz.
import type { SessionResponse } from './types'

const KEY = 'tw_session'

export interface StoredSession {
  token: string
  display_name: string
  avatar: string
  course_id: string | null
  can_view_trace: boolean
}

export function getSession(): StoredSession | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as StoredSession) : null
  } catch {
    return null
  }
}

export function setSession(s: SessionResponse | StoredSession): void {
  const stored: StoredSession = {
    token: s.token,
    display_name: s.display_name,
    avatar: s.avatar,
    course_id: s.course_id,
    can_view_trace: s.can_view_trace,
  }
  sessionStorage.setItem(KEY, JSON.stringify(stored))
}

export function updateSession(patch: Partial<StoredSession>): void {
  const cur = getSession()
  if (cur) setSession({ ...cur, ...patch })
}

export function clearSession(): void {
  sessionStorage.removeItem(KEY)
}

export function getToken(): string | null {
  return getSession()?.token ?? null
}
