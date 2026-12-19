import { useState } from "react"
import {
  Award, Check, Compass, Footprints, GitBranch, Leaf, Lightbulb, Medal,
  RefreshCw, Snowflake, Sprout, Sunrise, TreeDeciduous, TreePine, type LucideIcon,
} from "lucide-react"
import { TokenCoin } from "@/components/TokenCoin"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { tr } from "@/copy/tr"
import { rewardOf, useShop, type Shop } from "@/lib/shop"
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

function BadgeDialog({ badge, tone, shop, onClose }: { badge: Badge | undefined; tone: string; shop: Shop | null; onClose: () => void }) {
  const Icon = badge ? icons.get(badge.key) ?? Award : Award
  return (
    <Dialog open={!!badge} onOpenChange={open => { if (!open) onClose() }}>
      <DialogContent className="text-center">
        {badge && <>
          <span className={"mx-auto mb-3 grid size-24 place-items-center rounded-full " + tone}>
            <Icon aria-hidden size={44} strokeWidth={2.5} />
          </span>
          <DialogTitle className="pr-0 text-2xl">{badge.name}</DialogTitle>
          <DialogDescription>
            {badge.condition}{left(badge) && <>. {left(badge)}</>}
          </DialogDescription>
          {!badge.earned && <Bar value={badge.progress} max={badge.target} label={badge.name} />}
          <p className={"mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-base font-extrabold " + (badge.earned ? "bg-success-strong text-[var(--on-strong)]" : "bg-surface-2 text-text")}>
            {badge.earned && <Check aria-hidden size={18} />}
            <TokenCoin size={22} />
            {badge.earned ? t.rewardEarned(rewardOf(shop, badge.key)) : t.reward(rewardOf(shop, badge.key))}
          </p>
        </>}
      </DialogContent>
    </Dialog>
  )
}

export function BadgesPage() {
  const [key, select] = useState("")
  const shop = useShop()
  return <AccountPage>{({ badges }) => {
    const earned = badges.filter(b => b.earned)
    const pending = badges.filter(b => !b.earned)
    const ordered = [...earned, ...pending]
    const toneOf = (b: Badge) => b.earned ? tones[ordered.indexOf(b) % tones.length] : "bg-surface-2 text-muted"
    const selected = badges.find(b => b.key === key)
    return <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{t.badges}</h1>
          <p className="mt-1 text-base text-muted">{t.collectionOf(earned.length, badges.length)}</p>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full border-2 border-line bg-surface px-4 py-2 text-lg font-extrabold">
          <TokenCoin size={26} />
          {t.tokens(shop?.tokens ?? 0)}
        </p>
      </header>
      <ul className="grid min-w-0 grid-cols-3 gap-x-2 gap-y-5 pt-2 sm:grid-cols-4">
        {ordered.map(b => {
          const Icon = icons.get(b.key) ?? Award
          return (
            <li key={b.key}>
              <button type="button" onClick={() => select(b.key)}
                aria-label={`${b.name}, ${b.earned ? t.earned : t.ratio(b.progress, b.target)}`}
                className="group flex w-full flex-col items-center gap-2 rounded-2xl p-1 text-center">
                <span className={"grid size-[72px] place-items-center rounded-full transition-transform group-hover:scale-105 " + toneOf(b)}>
                  <Icon aria-hidden size={32} strokeWidth={2.5} />
                </span>
                <strong className={"text-base leading-tight " + (b.earned ? "text-text" : "text-muted")}>{b.name}</strong>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-muted">
                  <TokenCoin size={16} />{rewardOf(shop, b.key)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {badges.length === 0 && <p className="text-muted">{t.empty}</p>}
      <BadgeDialog badge={selected} tone={selected ? toneOf(selected) : ""} shop={shop} onClose={() => select("")} />
    </>
  }}</AccountPage>
}
