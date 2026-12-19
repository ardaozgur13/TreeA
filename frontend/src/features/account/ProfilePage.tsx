import { useRef, useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Bird, Leaf, LogOut, Snowflake, Sprout, Star, TreePine } from "lucide-react"
import { api } from "@/api"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { tr } from "@/copy/tr"
import { useCourse } from "@/course"
import { updateSession } from "@/session"
import { useTheme } from "@/theme"
import type { ProfilePatch, ProfileResponse } from "@/types"
import { AccountPage, Counter } from "./AccountPage"

const t = tr.account
const avatars = {
  sprout: Sprout, "tree-pine": TreePine, star: Star,
  snowflake: Snowflake, leaf: Leaf, bird: Bird,
}
const keys = Object.keys(avatars) as (keyof typeof avatars)[]
const row = "flex min-h-14 items-center justify-between gap-2 text-base font-extrabold"

function Appearance() {
  const { theme, setTheme, winter, setWinter } = useTheme()
  return <Card className="p-5">
    <fieldset className="min-w-0">
      <legend className="mb-3 text-lg font-extrabold">{t.appearance}</legend>
      <div className="grid grid-cols-3 rounded-2xl bg-surface-2 p-1">
        {(["system", "light", "dark"] as const).map(value => (
          <label key={value} className="grid cursor-pointer">
            <input type="radio" name="theme" value={value} checked={theme === value}
              onChange={() => setTheme(value)} className="peer sr-only" />
            <span className="grid min-h-12 place-items-center rounded-xl px-1 text-center text-base font-extrabold peer-checked:bg-primary-strong peer-checked:text-[var(--on-strong)] peer-focus-visible:outline-3 peer-focus-visible:outline-primary">
              {t[value]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
    <label className={row + " mt-4 border-t-2 border-line pt-2"}>
      {t.winter}
      <Switch checked={winter} onCheckedChange={setWinter} aria-label={t.winter}
        className="relative before:absolute before:-inset-y-2 before:inset-x-0" />
    </label>
  </Card>
}

function Editor({ data, update }: { data: ProfileResponse; update: (p: ProfileResponse) => void }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(data.display_name)
  const [avatar, setAvatar] = useState(data.avatar)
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
      const patch: ProfilePatch = { display_name: clean, avatar }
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
          setAvatar(data.avatar)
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
      <fieldset disabled={busy} className="min-w-0">
        <legend className="mb-2 text-sm font-bold">{t.avatar}</legend>
        <div className="flex flex-wrap justify-between gap-1">
          {keys.map(key => {
            const Icon = avatars[key]
            return <label key={key} className="cursor-pointer">
              <input type="radio" name="avatar" className="peer sr-only" aria-label={t.avatars[key]}
                checked={avatar === key} value={key} onChange={() => setAvatar(key)} />
              <span className="grid size-11 place-items-center rounded-full bg-surface-2 peer-checked:bg-primary-strong peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                <Icon aria-hidden />
              </span>
            </label>
          })}
        </div>
      </fieldset>
      {error && <p role="alert" className="border-l-4 border-error pl-2">{error}</p>}
      <Button type="submit" disabled={busy} className="w-full">{busy ? t.saving : t.save}</Button>
    </form>}
    <p aria-live="polite" className="text-sm">{saved && t.saved}</p>
  </div>
}

export function ProfilePage() {
  const navigate = useNavigate()
  return <AccountPage>{(data, update) => {
    const Icon = avatars[keys.find(k => k === data.avatar) ?? "sprout"]
    return <>
      <header className="space-y-2 text-center">
        <span className="mx-auto mb-3 grid size-28 place-items-center rounded-full bg-primary-strong text-[var(--on-strong)] shadow-[0_6px_0_var(--primary-dark)]">
          <Icon size={52} strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="text-3xl font-extrabold">{data.display_name}</h1>
        <p className="text-base text-muted">{data.goal ? t.goal(data.goal) : t.noGoal}</p>
      </header>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Counter center label={t.xp} value={data.stats.xp} />
        <Counter center label={t.level} value={data.stats.levels_done} />
        <Counter center label={t.badge} value={data.badges.filter(b => b.earned).length} />
      </div>
      <Appearance />
      <Card className="divide-y-2 divide-line px-5 py-1">
        <Editor data={data} update={update} />
        {data.step_count !== null && <p className={row}>
          {t.length}<span className="font-bold text-muted">{t.questions(data.step_count)}</span>
        </p>}
        {data.can_view_trace && <Link to="/motor" className={row}>
          {t.motor}<span className="font-bold text-muted">{t.open}</span>
        </Link>}
        <button type="button" className={row + " w-full text-left text-error"} onClick={() => {
          sessionStorage.clear()
          navigate("/giris", { replace: true })
        }}>{t.logout}<LogOut aria-hidden size={20} /></button>
      </Card>
    </>
  }}</AccountPage>
}
