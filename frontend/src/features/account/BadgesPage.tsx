import { useState } from "react"
import {
  Award, Check, Compass, Footprints, GitBranch, Leaf, Lightbulb, Medal,
  RefreshCw, Snowflake, Sprout, Sunrise, TreeDeciduous, TreePine, type LucideIcon,
} from "lucide-react"
import { Card } from "@/components/ui/card"
import { tr } from "@/copy/tr"
import { AccountPage } from "./AccountPage"

const t = tr.account
const icons = new Map<string, LucideIcon>([
  ["ilk_filiz", Sprout], ["ilk_yaprak", Leaf], ["dort_adim", Footprints],
  ["kok_saldim", TreePine], ["dal_verdim", GitBranch], ["merakli", Lightbulb],
  ["yeniden_filiz", RefreshCw], ["kasif", Compass], ["yeni_ufuk", Sunrise],
  ["kis_agaci", Snowflake], ["on_yaprak", Medal], ["ulu_cinar", TreeDeciduous],
])

export function BadgesPage() {
  const [key, select] = useState("")
  return <AccountPage>{({ badges }) => {
    const earned = badges.filter(b => b.earned)
    const pending = badges.filter(b => !b.earned)
    const selected = badges.find(b => b.key === key) ?? pending[0] ?? earned[0]
    return <>
      <header>
        <h1 className="text-2xl font-extrabold">{t.badges}</h1>
        <p className="text-sm text-muted">{t.collection} {t.ratio(earned.length, badges.length)}</p>
      </header>
      <fieldset className="grid min-w-0 grid-cols-3 gap-x-2 gap-y-4">
        <legend className="sr-only">{t.badges}</legend>
        {[...earned, ...pending].map((b, i) => {
          const Icon = icons.get(b.key) ?? Award
          const color = !b.earned ? "bg-surface-2 text-muted" : i % 2
            ? "bg-primary-strong text-white border-b-4 border-primary-dark"
            : "bg-success-strong text-white border-b-4 border-success"
          return (
            <label key={b.key} className="flex cursor-pointer flex-col items-center gap-1 text-center text-sm">
              <input type="radio" name="badge" className="peer sr-only" value={b.key}
                checked={selected.key === b.key} onChange={() => select(b.key)} />
              <span className={"mb-1 grid size-16 place-items-center rounded-full peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-2 peer-checked:ring-offset-bg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary " + color}>
                <Icon aria-hidden size={30} />
              </span>
              <strong>{b.name}</strong>
              <span className="flex items-center gap-1 text-muted">
                {b.earned ? <><Check aria-hidden size={16} />{t.earned}</> : t.ratio(b.progress, b.target)}
              </span>
            </label>
          )
        })}
      </fieldset>
      <Card aria-live="polite" className="p-4">
        {selected ? <>
          <h2 className="text-lg font-bold">{selected.name}</h2>
          <p className="text-muted">{selected.condition}</p>
        </> : t.empty}
      </Card>
    </>
  }}</AccountPage>
}
