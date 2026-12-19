// Ana sayfanın üst kısmı: selamlama, üç küçük istatistik kartı ve "Devam et" kartı.
// Seri yoktur (bölüm 3). Fidan bu sayfada yoktur.
import { Loader2, Play, Sparkles, TreePine } from 'lucide-react'
import { tr } from '@/copy/tr'
import { useShop } from '@/lib/shop'
import { levelTitle } from '@/lib/utils'
import type { StateResponse } from '@/types'
import { isPreparing } from './LearningPath'
import { TokenCoin } from './TokenCoin'
import { Button } from './ui/button'

export function HomeHeader({ state, onStart }: { state: StateResponse; onStart: () => void }) {
  const done = state.levels.filter((l) => l.status === 'done').length
  const seen = state.concepts.filter((c) => c.status !== 'unseen').length
  const shop = useShop(state.xp)
  return (
    <div className="mx-auto flex max-w-[480px] flex-col gap-4">
      <div>
        <h2 className="text-3xl font-extrabold">{tr.home.hello(state.display_name)}</h2>
        <p className="mt-1 text-base text-muted">{tr.home.goal(state.topic)}</p>
      </div>
      <ul className="grid grid-cols-3 gap-3">
        <Stat icon={<TokenCoin size={24} />} label={tr.home.statToken} value={shop ? String(shop.tokens) : '…'} sub={tr.home.statTokenSub} />
        <Stat icon={<TreePine className="size-6 text-success" aria-hidden />} label={tr.home.statLevels} value={String(done)} sub={tr.home.statLevelsSub} />
        <Stat icon={<Sparkles className="size-6 text-primary" aria-hidden />} label={tr.home.statConcepts} value={String(seen)} sub={tr.home.statConceptsSub(state.concepts.length)} />
      </ul>
      <ContinueCard state={state} onStart={onStart} />
    </div>
  )
}

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub: string }) {
  return (
    <li className="flex flex-col items-center rounded-2xl border-2 border-line bg-surface px-2 py-3 text-center">
      {icon}
      <span className="mt-1 text-sm text-muted">{label}</span>
      <span className="text-2xl leading-tight font-extrabold">{value}</span>
      <span className="text-xs text-muted">{sub}</span>
    </li>
  )
}

function ContinueCard({ state, onStart }: { state: StateResponse; onStart: () => void }) {
  const active = state.levels.find((l) => l.status === 'active')
  if (!active) return null
  const preparing = isPreparing(state)
  const total = active.step_count || state.active_steps.length
  const answered = state.active_steps.filter((s) => s.answered).length
  const pct = total ? Math.round((answered / total) * 100) : 0
  return (
    <section
      aria-label={tr.home.continueLabel}
      className="relative overflow-hidden rounded-3xl p-5 text-hero-text"
      style={{ background: 'linear-gradient(135deg, var(--hero-from), var(--hero-to))' }}
    >
      <TreePine aria-hidden className="absolute -right-4 -bottom-6 size-36 text-hero-text opacity-10" />
      <p className="text-sm text-hero-muted">{tr.home.continueLabel}</p>
      <h3 className="mt-0.5 text-xl font-extrabold">{levelTitle(active.seq, active.title)}</h3>
      <p className="text-sm text-hero-muted">{preparing ? tr.home.preparingText : active.note}</p>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-hero-text/15" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={tr.home.progress(answered, total)}>
          <div className="h-full rounded-full bg-success transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-sm font-bold whitespace-nowrap">{tr.home.progress(answered, total)}</span>
      </div>
      <Button className="mt-4" onClick={onStart} disabled={preparing} aria-busy={preparing || undefined}>
        {preparing ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Play className="size-5 fill-current" aria-hidden />}
        {preparing ? tr.home.preparing : answered > 0 ? tr.home.resume : tr.home.start}
      </Button>
    </section>
  )
}
