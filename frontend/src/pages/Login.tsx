// /giris: Jüri olarak gir, iki demo düğmesi, kullanıcı adı ve şifre (UI-2).
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, ApiError, json } from '@/api'
import { Mascot } from '@/components/Mascot'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DecoratedPine } from '@/components/Winter'
import { tr } from '@/copy/tr'
import { getSession, setSession } from '@/session'
import { useTheme } from '@/theme'
import type { DemoRequest, SessionResponse } from '@/types'

const inputCls =
  'h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-base text-text placeholder:text-muted focus:border-primary'

export function Login() {
  const navigate = useNavigate()
  const { winter } = useTheme()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState<null | 'login' | DemoRequest['template']>(null)
  const [error, setError] = useState<string | null>(null)
  const [demoKind, setDemoKind] = useState<DemoRequest['template'] | null>(null)
  const [demoPassword, setDemoPassword] = useState('')
  const [demoError, setDemoError] = useState<string | null>(null)

  if (getSession()) return <Navigate to="/" replace />

  function done(s: SessionResponse) {
    setSession(s)
    navigate(s.active_course_id ? '/' : '/basla', { replace: true })
  }

  const demoNames = { jury: tr.login.jury, ayse: tr.login.demoAyse, mehmet: tr.login.demoMehmet }

  function openDemo(kind: DemoRequest['template']) {
    if (busy) return
    setDemoKind(kind)
    setDemoPassword('')
    setDemoError(null)
  }

  async function demo(e: FormEvent) {
    e.preventDefault()
    if (busy || !demoKind || !demoPassword) return
    setBusy(demoKind)
    setDemoError(null)
    try {
      done(await api<SessionResponse>('/auth/demo', json('POST', { template: demoKind, password: demoPassword })))
    } catch (err) {
      setDemoError(
        err instanceof ApiError && err.status === 401
          ? tr.login.demoWrong
          : err instanceof ApiError && err.status !== 0
            ? err.detail || tr.login.demoFailed
            : tr.common.errorNetwork,
      )
      setDemoPassword('')
    } finally {
      setBusy(null)
    }
  }

  async function login(e: FormEvent) {
    e.preventDefault()
    if (busy || !username.trim() || !password) return
    setBusy('login')
    setError(null)
    try {
      done(await api<SessionResponse>('/auth/login', json('POST', { username: username.trim(), password })))
    } catch (err) {
      setError(err instanceof ApiError && err.status === 0 ? tr.common.errorNetwork : tr.login.failed)
      setPassword('')
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col">
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
        <div className="flex items-end justify-center gap-1">
          <DecoratedPine size={180} />
          <Mascot pose="idle" size={84} scarf={winter} className="-ml-4 mb-6" />
        </div>
        <div className="text-center">
          <h1 className="text-4xl font-extrabold">{tr.app.name}</h1>
          <p className="mx-auto mt-2 max-w-72 text-lg leading-snug text-muted">{tr.login.subtitle}</p>
        </div>

        <div className="flex flex-col gap-3">
          <Button block onClick={() => openDemo('jury')} disabled={!!busy}>
            {tr.login.jury}
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => openDemo('ayse')} disabled={!!busy}>
              {tr.login.demoAyse}
            </Button>
            <Button variant="secondary" onClick={() => openDemo('mehmet')} disabled={!!busy}>
              {tr.login.demoMehmet}
            </Button>
          </div>
        </div>

        <div>
          <p className="mb-3 text-center text-base text-muted">{tr.login.or}</p>
          <form onSubmit={login} className="flex flex-col gap-3" noValidate>
            <label className="flex flex-col">
              <span className="sr-only">{tr.login.username}</span>
              <input
                placeholder={tr.login.username}
                className={inputCls}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={32}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label className="flex flex-col">
              <span className="sr-only">{tr.login.password}</span>
              <input
                placeholder={tr.login.password}
                className={inputCls}
                type="password"
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && (
              <p role="alert" className="rounded-xl border-2 border-error bg-surface p-3 text-sm text-text">
                {error}
              </p>
            )}
            <Button type="submit" variant="secondary" block disabled={!!busy || !username.trim() || !password}>
              {busy === 'login' ? tr.login.submitting : tr.login.submit}
            </Button>
            <p className="text-center text-sm text-muted">{tr.login.passwordNote}</p>
          </form>
        </div>
        <p className="text-center text-sm text-muted">
          {tr.login.noAccount}{' '}
          <Link to="/kayit" className="rounded font-bold text-primary underline-offset-4 hover:underline">{tr.login.toRegister}</Link>
        </p>
      </div>
      <Dialog open={demoKind !== null} onOpenChange={(open) => { if (!open && !busy) setDemoKind(null) }}>
        <DialogContent>
          <DialogTitle className="text-2xl">{demoKind ? tr.login.demoTitle(demoNames[demoKind]) : ''}</DialogTitle>
          <DialogDescription>{tr.login.demoHelp}</DialogDescription>
          <form onSubmit={demo} className="mt-4 flex flex-col gap-3" noValidate>
            <label className="flex flex-col">
              <span className="sr-only">{tr.login.demoPassword}</span>
              <input
                autoFocus
                placeholder={tr.login.demoPassword}
                className={inputCls}
                type="password"
                autoComplete="off"
                maxLength={128}
                value={demoPassword}
                onChange={(e) => setDemoPassword(e.target.value)}
              />
            </label>
            {demoError && (
              <p role="alert" className="rounded-xl border-2 border-error bg-surface p-3 text-sm text-text">
                {demoError}
              </p>
            )}
            <Button type="submit" block disabled={!!busy || !demoPassword}>
              {busy && busy !== 'login' ? tr.login.submitting : tr.login.demoEnter}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  )
}
