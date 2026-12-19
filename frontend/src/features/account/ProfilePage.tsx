import { useRef, useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { LogOut, ShoppingBag } from "lucide-react"
import { api } from "@/api"
import { avatarIcon } from "@/components/Avatar"
import { TokenCoin } from "@/components/TokenCoin"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { tr } from "@/copy/tr"
import { useCourse } from "@/course"
import { shopAction, useShop } from "@/lib/shop"
import { updateSession } from "@/session"
import { useTheme } from "@/theme"
import type { ProfilePatch, ProfileResponse } from "@/types"
import { AccountPage, Counter } from "./AccountPage"

const t = tr.account
const row = "flex min-h-14 items-center justify-between gap-2 text-base font-extrabold"
const action = " -mx-3 rounded-xl px-3 hover:bg-surface-2"
const segment = "grid min-h-11 place-items-center rounded-xl px-3 text-center text-base font-extrabold peer-checked:bg-primary-strong peer-checked:text-[var(--on-strong)] peer-focus-visible:outline-3 peer-focus-visible:outline-primary"

function Appearance() {
  const { theme, setTheme } = useTheme()
  return <Card className="p-5">
    <fieldset className="min-w-0">
      <legend className="mb-3 text-lg font-extrabold">{t.appearance}</legend>
      <div className="grid grid-cols-3 rounded-2xl bg-surface-2 p-1">
        {(["system", "light", "dark"] as const).map(value => (
          <label key={value} className="grid">
            <input type="radio" name="theme" value={value} checked={theme === value}
              onChange={() => setTheme(value)} className="peer sr-only" />
            <span className={segment}>{t[value]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  </Card>
}

/** Level uzunluğu 2, 3 ya da 4 soru; sıradaki level'dan itibaren geçerli. */
function LevelLength({ value }: { value: number }) {
  const [current, setCurrent] = useState(value)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  async function choose(n: 2 | 3 | 4) {
    if (busy || n === current) return
    const before = current
    setCurrent(n)
    setBusy(true)
    try {
      await shopAction("/api/settings/step-count", { step_count: n })
      setNote(t.lengthSaved)
    } catch {
      setCurrent(before)
      setNote(t.lengthError)
    } finally {
      setBusy(false)
    }
  }
  return <div className="min-w-0 py-3">
    <div className={row + " min-h-0"}>
      <span id="length-label">{t.length}</span>
      <div role="radiogroup" aria-labelledby="length-label" className="grid grid-cols-3 rounded-2xl bg-surface-2 p-1">
        {([2, 3, 4] as const).map(n => (
          <label key={n} className="grid">
            <input type="radio" name="step_count" value={n} checked={current === n} disabled={busy}
              onChange={() => void choose(n)} className="peer sr-only" aria-label={t.questions(n)} />
            <span className={segment} aria-hidden>{n}</span>
          </label>
        ))}
      </div>
    </div>
    <p className="mt-1 text-sm text-muted" aria-live="polite">{note || t.lengthHelp}</p>
  </div>
}

function Editor({ data, update }: { data: ProfileResponse; update: (p: ProfileResponse) => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(data.display_name)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)
  const edit = useRef<HTMLDivElement>(null)
  const { reload } = useCourse()

  async function save(event: FormEvent) {
    event.preventDefault()
    if (lock.current) return
    const clean = name.trim().replace(/\s+/gu, " ")
    const length = Array.from(clean).length
    if (length < 2 || length > 24 || /[\p{C}<>]/u.test(name)) {
      setError(t.invalid)
      return
    }
    lock.current = true
    setBusy(true)
    setError("")
    try {
      const patch: ProfilePatch = { display_name: clean }
      const result = await api<ProfileResponse>("/api/me", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      })
      update(result)
      updateSession({ display_name: result.display_name })
      void reload() // üst çubuktaki ad ve simge de yenilensin
      setSaved(true)
      setEditing(false)
      requestAnimationFrame(() => edit.current?.querySelector("button")?.focus())
    } catch {
      setError(t.saveError)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  return <div>
    <div ref={edit} className={row}>
      {t.editTitle}
      <Button variant="ghost" aria-expanded={editing} disabled={busy} className="-mr-3 text-base font-extrabold text-muted"
        onClick={() => {
          setName(data.display_name)
          setSaved(false)
          setError("")
          setEditing(!editing)
        }}>{editing ? t.cancel : t.edit}</Button>
    </div>
    {editing && <form onSubmit={save} className="space-y-3 pb-4">
      <label className="block text-sm font-bold">
        {t.name}
        <input autoFocus disabled={busy} value={name} onChange={e => setName(e.target.value)}
          className="mt-1 block min-h-12 w-full rounded-xl border border-line bg-bg px-3 text-base" />
      </label>
      {error && <p role="alert" className="border-l-4 border-error pl-2">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? t.saving : t.save}</Button>
    </form>}
    <p aria-live="polite" className="text-sm">{saved && t.saved}</p>
  </div>
}

export function ProfilePage() {
  const navigate = useNavigate()
  const shop = useShop()
  return <AccountPage>{(data, update) => {
    const Icon = avatarIcon(shop?.avatar ?? data.avatar)
    return <>
      <header className="space-y-2 text-center">
        <span className="mx-auto mb-3 grid size-28 place-items-center rounded-full bg-primary-strong text-[var(--on-strong)] shadow-[0_6px_0_var(--primary-dark)]">
          <Icon size={52} strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="text-3xl font-extrabold">
          {shop?.title && <span className="text-primary">{shop.title} </span>}{data.display_name}
        </h1>
        <p className="text-base text-muted">{data.goal ? t.goal(data.goal) : t.noGoal}</p>
      </header>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Counter center label={t.level} value={data.stats.levels_done} />
        <Counter center label={t.badge} value={data.badges.filter(b => b.earned).length} />
        <Counter center label={t.token} value={shop?.tokens ?? 0} />
      </div>
      <Link to="/magaza" className="flex items-center justify-between gap-3 rounded-2xl border-2 border-line bg-surface p-5 text-base font-extrabold hover:bg-surface-2">
        <span className="flex items-center gap-3"><ShoppingBag aria-hidden size={24} className="text-primary" />{t.shopLink}</span>
        <span className="flex items-center gap-1.5"><TokenCoin size={22} />{shop?.tokens ?? 0}</span>
      </Link>
      <Appearance />
      <Card className="divide-y-2 divide-line px-5 py-1">
        <Editor data={data} update={update} />
        {data.step_count !== null && <LevelLength value={shop?.step_count ?? data.step_count} />}
        {data.can_view_trace && <Link to="/motor" className={row + action}>
          {t.motor}<span className="font-bold text-muted">{t.open}</span>
        </Link>}
        <button type="button" className={row + action + " w-[calc(100%+1.5rem)] text-left text-error"} onClick={() => {
          sessionStorage.clear()
          navigate("/giris", { replace: true })
        }}>{t.logout}<LogOut aria-hidden size={20} /></button>
      </Card>
    </>
  }}</AccountPage>
}
