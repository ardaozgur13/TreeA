// Oturum yalnız sessionStorage'da durur: aynı tarayıcıda iki sekme iki ayrı hesapla çalışır.
// Token adrese, loga ya da kalıcı depoya yazılmaz.
import type { SessionResponse } from './types'

const KEY = 'tw_session'

export interface StoredSession {
  token: string
  display_name: string
  label: string | null
  active_course_id: string | null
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
    label: s.label ?? null,
    active_course_id: s.active_course_id ?? null,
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
