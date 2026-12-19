// Kökten yukarı büyüyen ağaç (bölüm 3). Konum yalnız sunucudan gelen `side` ile belirlenir.
// Geçmiş level'lar görünür, gelecek level'lar çizilmez; yalnız tek bir kesikli "sonraki dal" çemberi var.
import { Check, Loader2, Play, Star } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { tr } from '@/copy/tr'
import { cn, shortDate } from '@/lib/utils'
import type { LevelView, Side, StateResponse } from '@/types'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'

export const ROW_H = 90
const X: Record<Side, number> = { left: 32, center: 50, right: 68 }
const VISIBLE_DONE = 4

type Row =
  | { kind: 'goal'; x: number }
  | { kind: 'next'; x: number }
  | { kind: 'active'; x: number; level: LevelView; preparing: boolean }
  | { kind: 'done'; x: number; level: LevelView }
  | { kind: 'older'; x: number; count: number }
  | { kind: 'root'; x: number }

export function isPreparing(state: StateResponse): boolean {
  const pending = state.steps.filter((s) => !s.answered)
  if (pending.length === 0) return state.levels.some((l) => l.status === 'active' && l.generating)
  return pending[0].status === 'generating'
}

export function buildRows(state: StateResponse, showOlder: boolean): Row[] {
  const done = state.levels.filter((l) => l.status === 'done').sort((a, b) => b.seq - a.seq)
  const active = state.levels.find((l) => l.status === 'active') ?? null
  const rows: Row[] = [{ kind: 'goal', x: 50 }, { kind: 'next', x: 50 }]
  if (active) rows.push({ kind: 'active', x: X[active.side], level: active, preparing: isPreparing(state) })
  const visible = showOlder ? done : done.slice(0, VISIBLE_DONE)
  for (const l of visible) rows.push({ kind: 'done', x: X[l.side], level: l })
  if (done.length > VISIBLE_DONE) rows.push({ kind: 'older', x: 50, count: done.length - VISIBLE_DONE })
  rows.push({ kind: 'root', x: 50 })
  return rows
}

function trunkPath(rows: Row[]): string {
  const pts = rows.map((r, i) => [r.x, i * ROW_H + ROW_H / 2] as const)
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const my = (y0 + y1) / 2
    d += ` C ${x0} ${my}, ${x1} ${my}, ${x1} ${y1}`
  }
  return d
}

interface Props {
  state: StateResponse
  onStart: () => void
  onGoal: () => void
}

export function TreeView({ state, onStart, onGoal }: Props) {
  const [showOlder, setShowOlder] = useState(false)
  const [summary, setSummary] = useState<LevelView | null>(null)
  const [nextInfo, setNextInfo] = useState(false)
  const rows = buildRows(state, showOlder)
  const height = rows.length * ROW_H

  return (
    <div className="relative mx-auto w-full max-w-[480px]" data-testid="tree">
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
      >
        <path d={trunkPath(rows)} fill="none" stroke="var(--trunk)" strokeWidth={10} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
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
              <DialogTitle>{tr.tree.levelTitle(summary.seq, summary.title)}</DialogTitle>
              <DialogDescription>{tr.tree.doneSummary(summary.correct_count, summary.step_count, summary.xp_earned)}</DialogDescription>
              {summary.finished_at && <p className="mt-2 text-sm text-muted">{tr.tree.finishedOn(shortDate(summary.finished_at))}</p>}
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

function Positioned({ x, children, className }: { x: number; children: ReactNode; className?: string }) {
  return (
    <div className={cn('absolute top-1/2 -translate-x-1/2 -translate-y-1/2', className)} style={{ left: `${x}%` }}>
      {children}
    </div>
  )
}

function Caption({ x, title, note }: { x: number; title: string; note?: string }) {
  // Sağdaki düğümün yazısı solda, diğerlerininki sağda durur.
  const right = x > 50
  return (
    <div
      className={cn('absolute top-1/2 w-[40%] -translate-y-1/2', right ? 'text-right' : 'text-left')}
      style={right ? { right: `${100 - x + 9}%` } : { left: `${x + 9}%` }}
    >
      <p className="truncate text-base font-extrabold">{title}</p>
      {note && <p className="truncate text-sm text-muted">{note}</p>}
    </div>
  )
}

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
  onDone: (l: LevelView) => void
  onNext: () => void
  onOlder: () => void
  showOlder: boolean
}) {
  switch (row.kind) {
    case 'goal':
      return (
        <Positioned x={row.x}>
          <button
            type="button"
            onClick={onGoal}
            aria-label={tr.tree.goalAria}
            className="inline-flex size-14 items-center justify-center rounded-full"
          >
            <Star className="size-12 fill-gold text-gold" aria-hidden />
          </button>
        </Positioned>
      )
    case 'next':
      return (
        <Positioned x={row.x}>
          <button
            type="button"
            onClick={onNext}
            aria-label={tr.tree.nextBranch}
            className="block size-10 rounded-full border-[3px] border-dashed border-trunk bg-bg"
          />
        </Positioned>
      )
    case 'active': {
      const { level, preparing } = row
      if (preparing) {
        return (
          <div className="absolute inset-0" aria-busy="true">
            <Positioned x={row.x}>
              <span className="flex size-[76px] items-center justify-center rounded-full bg-primary-strong text-[var(--on-strong)] shadow-[0_5px_0_var(--primary-dark)]">
                <Loader2 className="size-9 animate-spin" aria-hidden />
              </span>
            </Positioned>
            <Caption x={row.x} title={tr.tree.preparing} note={level.title} />
          </div>
        )
      }
      return (
        <button
          type="button"
          onClick={onStart}
          className="absolute inset-0 w-full rounded-2xl"
          aria-label={`${tr.tree.start}: ${tr.tree.levelTitle(level.seq, level.title)}`}
          data-testid="active-level"
        >
          <Positioned x={row.x}>
            <span className="flex size-[76px] items-center justify-center rounded-full bg-primary-strong text-[var(--on-strong)] shadow-[0_5px_0_var(--primary-dark)]">
              <Play className="size-9 translate-x-0.5 fill-current" aria-hidden />
            </span>
          </Positioned>
          <Caption x={row.x} title={tr.tree.start} note={`${level.title} · ${level.note}`} />
        </button>
      )
    }
    case 'done':
      return (
        <>
          <Positioned x={row.x}>
            <button
              type="button"
              onClick={() => onDone(row.level)}
              aria-label={tr.tree.doneAria(row.level.seq, row.level.title)}
              className="flex size-14 items-center justify-center rounded-full bg-success-strong text-[var(--on-strong)] shadow-[0_4px_0_color-mix(in_srgb,var(--success-strong)_70%,black)]"
            >
              <Check className="size-7" strokeWidth={3} aria-hidden />
            </button>
          </Positioned>
          <Caption x={row.x} title={row.level.title} note={row.level.note} />
        </>
      )
    case 'older':
      return (
        <Positioned x={row.x}>
          <Button variant="secondary" size="sm" onClick={onOlder} aria-expanded={showOlder}>
            {showOlder ? tr.tree.hideOlder : tr.tree.olderLevels(row.count)}
          </Button>
        </Positioned>
      )
    case 'root':
      return (
        <Positioned x={row.x}>
          <span className="inline-flex h-10 items-center rounded-full border-2 border-trunk bg-surface px-4 text-sm font-bold text-text">
            {tr.tree.root}
          </span>
        </Positioned>
      )
  }
}
