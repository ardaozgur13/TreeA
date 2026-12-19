// Aktif kursun durumu: tek yerden çekilir, üretim sürerken 2 saniyede bir yenilenir (UI-6).
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, ApiError } from './api'
import { tr } from './copy/tr'
import { getSession, updateSession } from './session'
import type { StateResponse } from './types'

export const POLL_MS = 2000

interface CourseValue {
  courseId: string | null
  state: StateResponse | null
  loading: boolean
  error: string | null
  reload: () => Promise<StateResponse | null>
  setState: (s: StateResponse) => void
  canViewTrace: boolean
}

const CourseContext = createContext<CourseValue | null>(null)

/** Üretim bekleniyor mu? Aktif level'ın cevaplanmamış adımlarından biri hâlâ hazırlanıyorsa evet. */
export function isGenerating(s: StateResponse | null): boolean {
  if (!s || s.status !== 'active') return false
  if (s.steps.some((st) => !st.answered && st.status === 'generating')) return true
  return s.levels.some((l) => l.status === 'active' && l.generating)
}

export function CourseProvider({ children }: { children: ReactNode }) {
  const [courseId, setCourseId] = useState<string | null>(() => getSession()?.course_id ?? null)
  const [state, setStateRaw] = useState<StateResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(!!courseId)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)

  const setState = useCallback((s: StateResponse) => {
    setStateRaw(s)
    setError(null)
    if (s.course_id !== getSession()?.course_id) updateSession({ course_id: s.course_id })
    setCourseId(s.course_id)
  }, [])

  const reload = useCallback(async (): Promise<StateResponse | null> => {
    const id = getSession()?.course_id ?? null
    if (!id) {
      setLoading(false)
      return null
    }
    if (inFlight.current) return null
    inFlight.current = true
    try {
      const s = await api<StateResponse>(`/courses/${encodeURIComponent(id)}/state`)
      setStateRaw(s)
      setError(null)
      return s
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : tr.common.errorUnknown)
      return null
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (courseId) void reload()
  }, [courseId, reload])

  const generating = isGenerating(state)
  useEffect(() => {
    if (!generating) return
    const t = window.setInterval(() => void reload(), POLL_MS)
    return () => window.clearInterval(t)
  }, [generating, reload])

  const canViewTrace = state?.can_view_trace ?? getSession()?.can_view_trace ?? false

  const value = useMemo(
    () => ({ courseId, state, loading, error, reload, setState, canViewTrace }),
    [courseId, state, loading, error, reload, setState, canViewTrace],
  )
  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>
}

export function useCourse(): CourseValue {
  const ctx = useContext(CourseContext)
  if (!ctx) throw new Error('useCourse, CourseProvider içinde kullanılmalı')
  return ctx
}
