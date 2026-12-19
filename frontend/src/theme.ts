// useTheme() -> {theme, setTheme, winter, setWinter}. Bölüm 4.3.
// İlk boyama public/theme.js'te olur; bu kanca sonraki değişiklikleri yönetir.
import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type ThemeChoice = 'system' | 'light' | 'dark'

const THEME_KEY = 'tw_theme'
const WINTER_KEY = 'tw_winter'

interface ThemeValue {
  theme: ThemeChoice
  setTheme: (t: ThemeChoice) => void
  winter: boolean
  setWinter: (on: boolean) => void
  /** Şu an çizilen tema (system çözülmüş hâli). */
  resolved: 'light' | 'dark'
}

const ThemeContext = createContext<ThemeValue | null>(null)

function readTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return v === 'light' || v === 'dark' ? v : 'system'
  } catch {
    return 'system'
  }
}

function readWinter(): boolean {
  try {
    return localStorage.getItem(WINTER_KEY) !== 'off'
  } catch {
    return true
  }
}

function systemDark(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeChoice>(readTheme)
  const [winter, setWinterState] = useState<boolean>(readWinter)
  const [sysDark, setSysDark] = useState<boolean>(systemDark)

  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = (e: MediaQueryListEvent) => setSysDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const resolved: 'light' | 'dark' = theme === 'system' ? (sysDark ? 'dark' : 'light') : theme

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolved)
  }, [resolved])

  useEffect(() => {
    document.documentElement.setAttribute('data-winter', winter ? 'on' : 'off')
  }, [winter])

  const setTheme = useCallback((t: ThemeChoice) => {
    setThemeState(t)
    try {
      localStorage.setItem(THEME_KEY, t)
    } catch {
      /* depolama kapalı */
    }
  }, [])

  const setWinter = useCallback((on: boolean) => {
    setWinterState(on)
    try {
      localStorage.setItem(WINTER_KEY, on ? 'on' : 'off')
    } catch {
      /* depolama kapalı */
    }
  }, [])

  const value = useMemo(() => ({ theme, setTheme, winter, setWinter, resolved }), [theme, setTheme, winter, setWinter, resolved])
  return createElement(ThemeContext.Provider, { value }, children)
}

export function useTheme(): ThemeValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme, ThemeProvider içinde kullanılmalı')
  return ctx
}
