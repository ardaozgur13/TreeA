import { useState } from "react"
import {
  Award, Check, Compass, Footprints, GitBranch, Leaf, Lightbulb, Medal,
  RefreshCw, Snowflake, Sprout, Sunrise, TreeDeciduous, TreePine, type LucideIcon,
} from "lucide-react"
import { Card } from "@/components/ui/card"
import { tr } from "@/copy/tr"
import type { Badge } from "@/types"
import { AccountPage, Bar } from "./AccountPage"

const t = tr.account
// Kazanılan rozetin rengi: yeşil, mor ve altın sırayla; altının üstünde koyu simge (beyaz yazı yasak).
const tones = [
  "bg-success-strong text-[var(--on-strong)] shadow-[0_5px_0_color-mix(in_srgb,var(--success-strong)_60%,black)]",
  "bg-primary-strong text-[var(--on-strong)] shadow-[0_5px_0_var(--primary-dark)]",
  "bg-gold text-text shadow-[0_5px_0_color-mix(in_srgb,var(--gold)_70%,black)]",
]
const icons = new Map<string, LucideIcon>([
  ["ilk_filiz", Sprout], ["ilk_yaprak", Leaf], ["dort_adim", Footprints],
  ["kok_saldim", TreePine], ["dal_verdim", GitBranch], ["merakli", Lightbulb],
  ["yeniden_filiz", RefreshCw], ["kasif", Compass], ["yeni_ufuk", Sunrise],
  ["kis_agaci", Snowflake], ["on_yaprak", Medal], ["ulu_cinar", TreeDeciduous],
])

/** "4 level tamamla" gibi koşullarda kalan miktar: "1 level kaldı". Birimi kesin değilse boş döner. */
function left(b: Badge): string {
  if (b.earned) return ""
  const m = /^(\d+)\s+(\S+)/u.exec(b.condition)
  if (!m || Number(m[1]) !== b.target || !(t.badgeUnits as readonly string[]).includes(m[2])) return ""
  return t.left(b.target - b.progress, m[2])
}

export function BadgesPage() {
  const [key, select] = useState("")
  return <AccountPage>{({ badges }) => {
    const earned = badges.filter(b => b.earned)
    const pending = badges.filter(b => !b.earned)
    const selected = badges.find(b => b.key === key) ?? pending[0] ?? earned[0]
    return <>
      <header>
        <h1 className="text-3xl font-extrabold">{t.badges}</h1>
        <p className="mt-1 text-base text-muted">{t.collectionOf(earned.length, badges.length)}</p>
      </header>
      <fieldset className="grid min-w-0 grid-cols-3 gap-x-2 gap-y-5 pt-2">
        <legend className="sr-only">{t.badges}</legend>
        {[...earned, ...pending].map((b, i) => {
          const Icon = icons.get(b.key) ?? Award
          const color = b.earned ? tones[i % tones.length] : "bg-surface-2 text-muted"
          return (
            <label key={b.key} className="flex cursor-pointer flex-col items-center gap-2 text-center">
              <input type="radio" name="badge" className="peer sr-only" value={b.key}
                checked={selected.key === b.key} onChange={() => select(b.key)} />
              <span className={"grid size-[72px] place-items-center rounded-full transition-transform peer-checked:ring-4 peer-checked:ring-primary/40 peer-checked:ring-offset-2 peer-checked:ring-offset-bg peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-primary " + color}>
                <Icon aria-hidden size={32} strokeWidth={2.5} />
              </span>
              <strong className={"text-base leading-tight " + (b.earned ? "text-text" : "text-muted")}>{b.name}</strong>
              <span className="sr-only">{b.earned ? t.earned : t.ratio(b.progress, b.target)}</span>
            </label>
          )
        })}
      </fieldset>
      <Card aria-live="polite" className="p-5">
        {selected ? <>
          <h2 className="flex items-center gap-2 text-xl font-extrabold">
            {selected.name}
            {selected.earned && <Check aria-hidden size={20} className="text-success" />}
          </h2>
          <p className="mt-1 text-base text-muted">
            {selected.condition}{left(selected) && <>. {left(selected)}</>}
          </p>
          {!selected.earned && <Bar value={selected.progress} max={selected.target} label={selected.name} />}
        </> : t.empty}
      </Card>
    </>
  }}</AccountPage>
}
