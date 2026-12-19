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
  return s.active_steps.some((st) => !st.answered && st.status === 'generating')
}

export function CourseProvider({ children }: { children: ReactNode }) {
  const [courseId, setCourseId] = useState<string | null>(() => getSession()?.active_course_id ?? null)
  const [state, setStateRaw] = useState<StateResponse | null>(null)
  const [loading, setLoading] = useState<boolean>(!!courseId)
  const [error, setError] = useState<string | null>(null)
  const inFlight = useRef<{ id: string; again: boolean; result: Promise<StateResponse | null> } | null>(null)
  const revision = useRef(0)

  const setState = useCallback((s: StateResponse) => {
    revision.current++
    setLoading(false)
    setStateRaw(s)
    setError(null)
    if (s.course_id !== getSession()?.active_course_id) updateSession({ active_course_id: s.course_id })
    setCourseId(s.course_id)
  }, [])

  const reload = useCallback(async (): Promise<StateResponse | null> => {
    const id = getSession()?.active_course_id ?? null
    if (!id) {
      setLoading(false)
      return null
    }
    if (inFlight.current?.id === id) {
      inFlight.current.again = true
      return inFlight.current.result
    }
    const url = `/courses/${encodeURIComponent(id)}/state`
    const job = { id, again: false, result: run() }
    inFlight.current = job
    return job.result

    async function run(): Promise<StateResponse | null> {
      try {
        for (;;) {
          const version = revision.current
          let data: StateResponse | null = null
          let message = null
          try {
            data = await api<StateResponse>(url)
          } catch (e) {
            message = e instanceof ApiError ? e.detail : tr.common.errorUnknown
          }
          if (inFlight.current !== job || getSession()?.active_course_id !== id) return null
          if (job.again) {
            job.again = false
            continue
          }
          if (version !== revision.current) return null
          if (data) setStateRaw(data)
          setError(message)
          return data
        }
      } finally {
        if (inFlight.current === job) {
          inFlight.current = null
          setLoading(false)
        }
      }
    }
  }, [])

  useEffect(() => {
    if (courseId) void reload()
  }, [courseId, reload])

  const generating = isGenerating(state)
  useEffect(() => {
    if (!generating) return
    const t = window.setInterval(() => {
      if (!inFlight.current) void reload()
    }, POLL_MS)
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
