// Kökten yukarı büyüyen ağaç (bölüm 3, docs/gorseller/2-agac.png). Konum yalnız sunucudan gelen `side` ile belirlenir.
// Geçmiş level'lar görünür, gelecek level'lar çizilmez; yalnız tek bir kesikli "sonraki dal" çemberi var.
import { Check, Loader2, Play, Sprout, Star } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { tr } from '@/copy/tr'
import { cn, levelTitle } from '@/lib/utils'
import type { LevelNode, Side, StateResponse } from '@/types'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'

export const ROW_H = 112
const X: Record<Side, number> = { left: 30, center: 50, right: 70 }
const VISIBLE_DONE = 4

type Row =
  | { kind: 'goal'; x: number; topic: string }
  | { kind: 'next'; x: number }
  | { kind: 'active'; x: number; level: LevelNode; preparing: boolean }
  | { kind: 'done'; x: number; level: LevelNode }
  | { kind: 'older'; x: number; count: number }
  | { kind: 'root'; x: number }

export function isPreparing(state: StateResponse): boolean {
  const pending = state.active_steps.filter((s) => !s.answered)
  return pending.length > 0 && pending[0].status === 'generating'
}

export function buildRows(state: StateResponse, showOlder: boolean): Row[] {
  const done = state.levels.filter((l) => l.status === 'done').sort((a, b) => b.seq - a.seq)
  const active = state.levels.find((l) => l.status === 'active') ?? null
  const rows: Row[] = [{ kind: 'goal', x: 50, topic: state.topic }, { kind: 'next', x: 50 }]
  if (active) rows.push({ kind: 'active', x: X[active.side], level: active, preparing: isPreparing(state) })
  const visible = showOlder ? done : done.slice(0, VISIBLE_DONE)
  for (const l of visible) rows.push({ kind: 'done', x: X[l.side], level: l })
  if (done.length > VISIBLE_DONE) rows.push({ kind: 'older', x: 50, count: done.length - VISIBLE_DONE })
  rows.push({ kind: 'root', x: 50 })
  return rows
}

type Pt = readonly [number, number]

function curve(pts: Pt[]): string {
  if (pts.length === 0) return ''
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const my = (y0 + y1) / 2
    d += ` C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`
  }
  return d
}

/** Yıldızdan sonraki dala ve oradan aktif düğüme giden noktalı yol; aktif düğümden köke kahverengi gövde. */
function paths(rows: Row[]): { dotted: string; trunk: string } {
  const pts = rows.map((r, i) => [r.x, i * ROW_H + ROW_H / 2] as Pt)
  const split = rows.findIndex((r) => r.kind === 'active' || r.kind === 'done')
  const cut = split === -1 ? 1 : split
  const last = pts[pts.length - 1]
  // Gövde son satırın altına kadar uzar, kar zeminine girer.
  const trunkPts = [...pts.slice(cut, -1), [last[0], last[1] + ROW_H / 2] as Pt]
  return { dotted: curve(pts.slice(0, cut + 1)), trunk: curve(trunkPts) }
}

interface Props {
  state: StateResponse
  onStart: () => void
  onGoal: () => void
}

export function TreeView({ state, onStart, onGoal }: Props) {
  const [showOlder, setShowOlder] = useState(false)
  const [summary, setSummary] = useState<LevelNode | null>(null)
  const [nextInfo, setNextInfo] = useState(false)
  const rows = buildRows(state, showOlder)
  const height = rows.length * ROW_H
  const { dotted, trunk } = paths(rows)

  return (
    <div className="relative mx-auto w-full max-w-[480px]" data-testid="tree">
      <PineBackdrop height={height} />
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
        <path d={dotted} fill="none" stroke="var(--primary)" strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round" strokeDasharray="0.1 14" vectorEffect="non-scaling-stroke" />
        <path d={trunk} fill="none" stroke="var(--trunk)" strokeWidth={14} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>

      <ol className="relative" style={{ height }}>
        {rows.map((r, i) => (
          <li key={`${r.kind}-${i}`} className="relative" style={{ height: ROW_H }}>
            <RowView
              row={r}
              onStart={onStart}
              onGoal={onGoal}
              onDone={setSummary}
              onNext={() => setNextInfo(true)}
              onOlder={() => setShowOlder((v) => !v)}
              showOlder={showOlder}
            />
          </li>
        ))}
      </ol>

      <Dialog open={!!summary} onOpenChange={(o) => !o && setSummary(null)}>
        <DialogContent>
          {summary && (
            <>
              <DialogTitle>{levelTitle(summary.seq, summary.title)}</DialogTitle>
              <DialogDescription>{tr.tree.doneSummary(summary.correct, summary.step_count, summary.xp_earned)}</DialogDescription>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={nextInfo} onOpenChange={setNextInfo}>
        <DialogContent>
          <DialogTitle>{tr.tree.title}</DialogTitle>
          <DialogDescription>{tr.tree.nextBranch}</DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Arka planda üç katlı soluk çam silueti; ağacın boyuna göre uzar. */
function PineBackdrop({ height }: { height: number }) {
  const h = height
  const tier = (top: number, bottom: number, half: number) => `M50 ${top} L${50 + half} ${bottom} H${50 - half} Z`
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none">
      <g fill="var(--pine)">
        <path d={tier(ROW_H * 0.45, h * 0.36, 26)} />
        <path d={tier(h * 0.2, h * 0.62, 36)} />
        <path d={tier(h * 0.42, h * 0.9, 46)} />
      </g>
    </svg>
  )
}

function Positioned({ x, children, className }: { x: number; children: ReactNode; className?: string }) {
  return (
    <div className={cn('absolute top-1/2 -translate-x-1/2 -translate-y-1/2', className)} style={{ left: `${x}%` }}>
      {children}
    </div>
  )
}

/** Düğümün yazısı: sağdaki düğümde solda, diğerlerinde sağda. */
function Caption({ x, gap = 11, children }: { x: number; gap?: number; children: ReactNode }) {
  const right = x > 50
  return (
    <div
      className={cn('absolute top-1/2 flex w-[46%] -translate-y-1/2 flex-col', right ? 'items-end text-right' : 'items-start text-left')}
      style={right ? { right: `${100 - x + gap}%` } : { left: `${x + gap}%` }}
    >
      {children}
    </div>
  )
}

function Title({ children }: { children: ReactNode }) {
  return <p className="text-base leading-tight font-extrabold text-text">{children}</p>
}

function Note({ children }: { children: ReactNode }) {
  return <p className="mt-0.5 text-sm leading-snug text-muted">{children}</p>
}

const ACTIVE_NODE =
  'flex size-[76px] items-center justify-center rounded-full bg-primary-strong text-[var(--on-strong)] shadow-[0_6px_0_var(--primary-dark)] ring-[10px] ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]'

function RowView({
  row,
  onStart,
  onGoal,
  onDone,
  onNext,
  onOlder,
  showOlder,
}: {
  row: Row
  onStart: () => void
  onGoal: () => void
  onDone: (l: LevelNode) => void
  onNext: () => void
  onOlder: () => void
  showOlder: boolean
}) {
  switch (row.kind) {
    case 'goal':
      return (
        <>
          <Positioned x={row.x}>
            <button type="button" onClick={onGoal} aria-label={tr.tree.goalAria} className="inline-flex size-14 items-center justify-center rounded-full">
              <Star className="size-12 fill-gold text-gold" aria-hidden />
            </button>
          </Positioned>
          <Caption x={row.x} gap={9}>
            <Title>{tr.tree.goal}</Title>
            <Note>{row.topic}</Note>
          </Caption>
        </>
      )
    case 'next':
      return (
        <>
          <Positioned x={row.x}>
            <button
              type="button"
              onClick={onNext}
              aria-label={tr.tree.nextBranch}
              className="flex size-12 items-center justify-center rounded-full border-[3px] border-dashed border-primary bg-surface text-primary"
            >
              <Sprout className="size-5" aria-hidden />
            </button>
          </Positioned>
          <Caption x={row.x} gap={9}>
            <Note>{tr.tree.nextBranch}</Note>
          </Caption>
        </>
      )
    case 'active': {
      const { level, preparing } = row
      const title = levelTitle(level.seq, level.title)
      if (preparing) {
        return (
          <div className="absolute inset-0" aria-busy="true">
            <Positioned x={row.x}>
              <span className={ACTIVE_NODE}>
                <Loader2 className="size-9 animate-spin" aria-hidden />
              </span>
            </Positioned>
            <Caption x={row.x} gap={13}>
              <Title>{tr.tree.preparing}</Title>
              <Note>{title}</Note>
            </Caption>
          </div>
        )
      }
      return (
        <>
          <Positioned x={row.x}>
            <button type="button" onClick={onStart} className={ACTIVE_NODE} aria-label={`${tr.tree.start}: ${title}`} data-testid="active-level">
              <Play className="size-9 translate-x-0.5 fill-current" aria-hidden />
            </button>
          </Positioned>
          <Caption x={row.x} gap={13}>
            <Title>{title}</Title>
            <Note>{tr.tree.activeNote(level.step_count, level.note)}</Note>
            <Button size="sm" className="mt-2" onClick={onStart} tabIndex={-1} aria-hidden>
              {tr.tree.start}
            </Button>
          </Caption>
        </>
      )
    }
    case 'done': {
      const title = levelTitle(row.level.seq, row.level.title)
      return (
        <>
          <Positioned x={row.x}>
            <button
              type="button"
              onClick={() => onDone(row.level)}
              aria-label={tr.tree.doneAria(title)}
              className="flex size-14 items-center justify-center rounded-full bg-success-strong text-[var(--on-strong)] shadow-[0_5px_0_color-mix(in_srgb,var(--success-strong)_70%,black)]"
            >
              <Check className="size-7" strokeWidth={3} aria-hidden />
            </button>
          </Positioned>
          <Caption x={row.x}>
            <Title>{title}</Title>
            <Note>{tr.tree.doneXp(row.level.xp_earned)}</Note>
          </Caption>
        </>
      )
    }
    case 'older':
      return (
        <Positioned x={row.x}>
          <Button variant="secondary" size="sm" onClick={onOlder} aria-expanded={showOlder}>
            {showOlder ? tr.tree.hideOlder : tr.tree.olderLevels(row.count)}
          </Button>
        </Positioned>
      )
    case 'root':
      // Gövde buradan kar zeminine iner; ayrıca bir etiket çizilmez.
      return <span className="sr-only">{tr.tree.root}</span>
  }
}
