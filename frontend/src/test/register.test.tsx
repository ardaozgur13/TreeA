import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { setFetcher } from '@/api'
import { PasswordMeter } from '@/components/PasswordMeter'
import { tr } from '@/copy/tr'
import { passwordStrength } from '@/lib/password'
import { Login } from '@/pages/Login'
import { Register } from '@/pages/Register'
import { clearSession, getSession } from '@/session'
import { ThemeProvider } from '@/theme'

const t = tr.register

function at(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/giris" element={<Login />} />
          <Route path="/kayit" element={<Register />} />
          <Route path="/basla" element={<p>basla</p>} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  )
}

beforeEach(() => clearSession())
afterEach(() => {
  cleanup()
  setFetcher(null)
})

it('şifre gücünü üç düzeyde ölçer, 8 karakterden kısası zayıftır', () => {
  expect(passwordStrength('Ab1!')).toBe(0)
  expect(passwordStrength('aaaaaaaaaa')).toBe(0)
  expect(passwordStrength('agaclar12')).toBe(1)
  expect(passwordStrength('Agaclar-2026!')).toBe(2)
})

it('güç çubuğu zayıfta bir, ortada iki, güçlüde üç bölme yakar', () => {
  for (const [pw, lit] of [['kisa', 1], ['agaclar12', 2], ['Agaclar-2026!', 3]] as const) {
    const { container, unmount } = render(<PasswordMeter password={pw} />)
    const parts = container.querySelectorAll('[role=meter] > span')
    expect(parts).toHaveLength(3)
    expect([...parts].filter((p) => !p.className.includes('bg-surface-2'))).toHaveLength(lit)
    unmount()
  }
})

it('giriş ve kayıt ekranları birbirine bağlantı verir', () => {
  at('/giris')
  fireEvent.click(screen.getByRole('link', { name: tr.login.toRegister }))
  expect(screen.getByRole('heading', { name: t.title })).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: t.toLogin }))
  expect(screen.getByRole('button', { name: tr.login.jury })).toBeTruthy()
})

it('8 karakterden kısa şifreyle gönderilmez, geçerli formda hesap açıp başlangıca gider', async () => {
  let sent: unknown = null
  setFetcher(async (_url, init) => {
    sent = JSON.parse(String(init.body))
    return new Response(JSON.stringify({ token: 't', display_name: 'Deniz', label: null, active_course_id: null, can_view_trace: false }), { status: 201 })
  })
  at('/kayit')
  fireEvent.change(screen.getByPlaceholderText(t.displayName), { target: { value: 'Deniz' } })
  fireEvent.change(screen.getByPlaceholderText(t.username), { target: { value: 'Deniz_1' } })
  fireEvent.change(screen.getByPlaceholderText(t.password), { target: { value: 'kisa' } })
  expect((screen.getByRole('button', { name: t.submit }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.change(screen.getByPlaceholderText(t.password), { target: { value: 'Agaclar-2026!' } })
  fireEvent.click(screen.getByRole('button', { name: t.submit }))
  await screen.findByText('basla')
  expect(sent).toEqual({ username: 'deniz_1', password: 'Agaclar-2026!', display_name: 'Deniz' })
  expect(getSession()?.display_name).toBe('Deniz')
})

it('demo düğmesi şifre sorar; şifreyle girer, yanlışta uyarır', async () => {
  const sent: unknown[] = []
  setFetcher(async (_url, init) => {
    const body = JSON.parse(String(init.body))
    sent.push(body)
    if (body.password !== 'ortak-sifre') return new Response(JSON.stringify({ detail: 'x' }), { status: 401 })
    return new Response(JSON.stringify({ token: 't', display_name: 'Jüri', label: null, active_course_id: null, can_view_trace: true }), { status: 200 })
  })
  render(<ThemeProvider><MemoryRouter initialEntries={['/giris']}><Routes>
    <Route path="/giris" element={<Login />} />
    <Route path="/basla" element={<p>başla-sayfası</p>} />
    <Route path="/" element={<p>başla-sayfası</p>} />
  </Routes></MemoryRouter></ThemeProvider>)
  fireEvent.click(screen.getByRole('button', { name: tr.login.jury }))
  const input = await screen.findByPlaceholderText(tr.login.demoPassword)
  fireEvent.change(input, { target: { value: 'yanlis' } })
  fireEvent.click(screen.getByRole('button', { name: tr.login.demoEnter }))
  await screen.findByText(tr.login.demoWrong)
  fireEvent.change(input, { target: { value: 'ortak-sifre' } })
  fireEvent.click(screen.getByRole('button', { name: tr.login.demoEnter }))
  await screen.findByText('başla-sayfası')
  expect(sent).toEqual([{ template: 'jury', password: 'yanlis' }, { template: 'jury', password: 'ortak-sifre' }])
  setFetcher(null)
})
