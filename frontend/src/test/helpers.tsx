import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { setFetcher } from '@/api'
import { CourseProvider } from '@/course'
import { mockFetch, resetMock } from '@/mock'
import { setSession } from '@/session'
import { ThemeProvider } from '@/theme'

export function login(persona: 'jury' | 'student', courseId: string | null = 'c-0001') {
  resetMock(persona)
  setFetcher(mockFetch)
  setSession({ token: 'test.token', display_name: 'Deneme', label: null, active_course_id: courseId, can_view_trace: persona === 'jury' })
}

export function renderAt(path: string, routes: { path: string; element: ReactNode }[]) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <CourseProvider>
          <Routes>
            {routes.map((r) => (
              <Route key={r.path} path={r.path} element={r.element} />
            ))}
            <Route path="*" element={<p data-testid="elsewhere">elsewhere</p>} />
          </Routes>
        </CourseProvider>
      </MemoryRouter>
    </ThemeProvider>,
  )
}
