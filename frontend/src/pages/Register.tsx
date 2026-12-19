// /kayit: öğrenci hesabı açar (doküman bölüm 18). Şifre en az 8 karakter; altta güç çubuğu.
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, ApiError, json } from '@/api'
import { Mascot } from '@/components/Mascot'
import { PasswordMeter } from '@/components/PasswordMeter'
import { Button } from '@/components/ui/button'
import { tr } from '@/copy/tr'
import { MIN_PASSWORD } from '@/lib/password'
import { getSession, setSession } from '@/session'
import type { SessionResponse } from '@/types'

const t = tr.register
const inputCls =
  'h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-base text-text placeholder:text-muted focus:border-primary'
const USERNAME = /^[a-z0-9_.-]{3,32}$/

export function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Yalnız sayfa açılırken oturum varsa ana sayfaya dön; kayıttan sonra /basla'ya gidişi ezmesin.
  const [signedIn] = useState(() => !!getSession())

  if (signedIn) return <Navigate to="/" replace />

  const cleanName = name.trim().replace(/\s+/g, ' ')
  const cleanUser = username.trim().toLowerCase()
  const short = password.length < MIN_PASSWORD

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    if (cleanName.length < 2 || cleanName.length > 24 || /[<>]/.test(cleanName)) return setError(t.badName)
    if (!USERNAME.test(cleanUser)) return setError(t.badUsername)
    if (short) return setError(t.tooShort(MIN_PASSWORD - password.length))
    setBusy(true)
    setError(null)
    try {
      const s = await api<SessionResponse>('/auth/register', json('POST', { username: cleanUser, password, display_name: cleanName }))
      setSession(s)
      navigate('/basla', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? (err.status === 0 ? tr.common.errorNetwork : err.detail || t.failed) : t.failed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="relative flex min-h-dvh flex-col">
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
        <div className="flex justify-center">
          <Mascot pose="idle" size={96} />
        </div>
        <div className="text-center">
          <h1 className="text-4xl font-extrabold">{t.title}</h1>
          <p className="mx-auto mt-2 max-w-72 text-lg leading-snug text-muted">{t.subtitle}</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <label className="flex flex-col">
            <span className="sr-only">{t.displayName}</span>
            <input placeholder={t.displayName} className={inputCls} autoComplete="nickname" maxLength={24}
              value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="sr-only">{t.username}</span>
            <input placeholder={t.username} className={inputCls} autoComplete="username" autoCapitalize="none"
              spellCheck={false} maxLength={32} value={username} onChange={(e) => setUsername(e.target.value)} aria-describedby="username-help" />
            <span id="username-help" className="px-1 text-sm text-muted">{t.usernameHelp}</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="sr-only">{t.password}</span>
            <input placeholder={t.password} className={inputCls} type="password" autoComplete="new-password"
              maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="password-help" />
            <span id="password-help" className="px-1 text-sm text-muted">{t.passwordHelp}</span>
          </label>
          <PasswordMeter password={password} />
          {error && (
            <p role="alert" className="rounded-xl border-2 border-error bg-surface p-3 text-sm text-text">{error}</p>
          )}
          <Button type="submit" block disabled={busy || !cleanName || !cleanUser || short}>
            {busy ? t.submitting : t.submit}
          </Button>
          <p className="text-center text-sm text-muted">{tr.login.passwordNote}</p>
        </form>
        <p className="text-center text-sm text-muted">
          {t.haveAccount}{' '}
          <Link to="/giris" className="rounded font-bold text-primary underline-offset-4 hover:underline">{t.toLogin}</Link>
        </p>
      </div>
    </main>
  )
}
