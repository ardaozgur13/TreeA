// Ana sayfadaki öğrenme yolu: yukarıdan aşağı zikzak düğümler.
// Biten level'lar üstte, aktif level ortada, altında tek bir "sonraki dal" durağı ve hedef.
// Gelecek level'lar kilitli durak olarak çizilmez (bölüm 3): sonraki level henüz yoktur, son cevaba göre tasarlanır.
// Yatay konum yalnız sunucudan gelen `side` ile belirlenir.
import { Check, Flag, Loader2, Play, Sprout } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { tr } from '@/copy/tr'
import { cn, levelTitle } from '@/lib/utils'
import type { LevelNode, Side, StateResponse } from '@/types'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'

export const ROW_H = 132
const NODE_Y = 52 // düğüm merkezinin satır içindeki yüksekliği
const OFFSET: Record<Side, number> = { left: -76, center: 0, right: 76 }
const VISIBLE_DONE = 5
const PAD_TOP = 48 // aktif düğümün balonu üstteki şeride binmesin

export type PathRow =
  | { kind: 'done'; side: Side; level: LevelNode }
  | { kind: 'active'; side: Side; level: LevelNode; preparing: boolean; started: boolean }
  | { kind: 'next'; side: Side }
  | { kind: 'goal'; side: Side; topic: string }

export function isPreparing(state: StateResponse): boolean {
  const pending = state.active_steps.filter((s) => !s.answered)
  return pending.length > 0 && pending[0].status === 'generating'
}

export function buildPath(state: StateResponse, showOlder: boolean): { rows: PathRow[]; hidden: number } {
  const done = state.levels.filter((l) => l.status === 'done').sort((a, b) => a.seq - b.seq)
  const active = state.levels.find((l) => l.status === 'active') ?? null
  const hidden = showOlder ? 0 : Math.max(0, done.length - VISIBLE_DONE)
  const rows: PathRow[] = done.slice(hidden).map((l) => ({ kind: 'done', side: l.side, level: l }))
  if (active) rows.push({
      kind: 'active',
      side: active.side,
      level: active,
      preparing: isPreparing(state),
      started: state.active_steps.some((s) => s.answered),
    })
  // Sonraki dal, son düğümün karşı tarafında durur; yön tahmin edilmez, yalnız yol okunaklı olsun diye.
  const lastSide = rows.length ? rows[rows.length - 1].side : 'center'
  rows.push({ kind: 'next', side: lastSide === 'left' ? 'right' : lastSide === 'right' ? 'left' : 'center' })
  rows.push({ kind: 'goal', side: 'center', topic: state.topic })
  return { rows, hidden }
}

interface Props {
  state: StateResponse
  onStart: () => void
  onGoal: () => void
}

export function LearningPath({ state, onStart, onGoal }: Props) {
  const [showOlder, setShowOlder] = useState(false)
  const [summary, setSummary] = useState<LevelNode | null>(null)
  const [nextInfo, setNextInfo] = useState(false)
  const activeRef = useRef<HTMLDivElement>(null)
  const scrolled = useRef(false)
  const { rows, hidden } = buildPath(state, showOlder)

  // Açılışta bir kez aktif düğüme kaydır.
  useEffect(() => {
    if (scrolled.current || !activeRef.current) return
    scrolled.current = true
    activeRef.current.scrollIntoView?.({ block: 'center' })
  }, [rows.length])

  return (
    <div className="relative" data-testid="tree">
      {hidden > 0 && (
        <div className="mb-2 flex justify-center">
          <Button variant="secondary" size="sm" onClick={() => setShowOlder(true)}>
            {tr.tree.olderLevels(hidden)}
          </Button>
        </div>
      )}
      {showOlder && state.levels.filter((l) => l.status === 'done').length > VISIBLE_DONE && (
        <div className="mb-2 flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => setShowOlder(false)}>
            {tr.tree.hideOlder}
          </Button>
        </div>
      )}

      <ol className="relative mx-auto max-w-[420px]" style={{ height: rows.length * ROW_H + PAD_TOP }}>
        <Dots rows={rows} />
        {rows.map((r, i) => (
          <li key={`${r.kind}-${i}`} className="absolute inset-x-0" style={{ top: PAD_TOP + i * ROW_H, height: ROW_H }}>
            <Row
              row={r}
              activeRef={activeRef}
              onStart={onStart}
              onGoal={onGoal}
              onDone={setSummary}
              onNext={() => setNextInfo(true)}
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
          <DialogTitle>{tr.home.pathTitle}</DialogTitle>
          <DialogDescription>{tr.home.nextBranch}</DialogDescription>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** Düğümler arasında üç küçük nokta: yol hissi verir, çizgi kalabalığı yapmaz. */
function Dots({ rows }: { rows: PathRow[] }) {
  const dots: { x: number; y: number; future: boolean }[] = []
  for (let i = 0; i < rows.length - 1; i++) {
    const a = OFFSET[rows[i].side]
    const b = OFFSET[rows[i + 1].side]
    const y0 = PAD_TOP + i * ROW_H + NODE_Y + 44
    const y1 = PAD_TOP + (i + 1) * ROW_H + NODE_Y - 44
    const future = rows[i].kind === 'active' || rows[i].kind === 'next'
    for (const t of [0.2, 0.5, 0.8]) dots.push({ x: a + (b - a) * t, y: y0 + (y1 - y0) * t, future })
  }
  return (
    <>
      {dots.map((d, i) => (
        <span
          key={i}
          aria-hidden
          className={cn('absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full', d.future ? 'bg-primary/40' : 'bg-success/50')}
          style={{ left: `calc(50% + ${d.x}px)`, top: d.y }}
        />
      ))}
    </>
  )
}

function At({ side, children }: { side: Side; children: ReactNode }) {
  return (
    <div className="absolute flex flex-col items-center" style={{ left: `calc(50% + ${OFFSET[side]}px)`, top: NODE_Y, transform: 'translate(-50%, -50%)' }}>
      {children}
    </div>
  )
}

/** Etiket düğümün yanında durur: soldaki düğümün sağında, sağdakinin solunda, ortadakinin altında. */
function Label({ title, note, side }: { title: string; note?: string; side: Side }) {
  const pos =
    side === 'left'
      ? 'left-full top-1/2 ml-4 -translate-y-1/2 text-left'
      : side === 'right'
        ? 'right-full top-1/2 mr-4 -translate-y-1/2 text-right'
        : 'top-full mt-3 text-center'
  return (
    <div className={cn('pointer-events-none absolute w-40', pos)}>
      <p className="text-sm leading-tight font-extrabold text-text">{title}</p>
      {note && <p className="mt-0.5 text-xs leading-snug text-muted">{note}</p>}
    </div>
  )
}

const NODE = 'relative flex items-center justify-center rounded-full transition-transform active:translate-y-1'

function Row({
  row,
  activeRef,
  onStart,
  onGoal,
  onDone,
  onNext,
}: {
  row: PathRow
  activeRef: React.RefObject<HTMLDivElement | null>
  onStart: () => void
  onGoal: () => void
  onDone: (l: LevelNode) => void
  onNext: () => void
}) {
  switch (row.kind) {
    case 'done': {
      const title = levelTitle(row.level.seq, row.level.title)
      return (
        <At side={row.side}>
          <button
            type="button"
            onClick={() => onDone(row.level)}
            aria-label={tr.tree.doneAria(title)}
            className={cn(NODE, 'size-16 bg-success-strong text-[var(--on-strong)] shadow-[0_6px_0_color-mix(in_srgb,var(--success-strong)_65%,black)]')}
          >
            <Check className="size-8" strokeWidth={3.5} aria-hidden />
          </button>
          <Label side={row.side} title={title} note={tr.tree.doneXp(row.level.xp_earned)} />
        </At>
      )
    }
    case 'active': {
      const { level, preparing } = row
      const title = levelTitle(level.seq, level.title)
      return (
        <div ref={activeRef}>
          <At side={row.side}>
            <span className="absolute bottom-full mb-4 rounded-xl border-2 border-primary bg-surface px-3 py-1 text-sm font-extrabold whitespace-nowrap text-primary shadow-[0_3px_0_var(--line)]">
              {preparing ? tr.home.preparing : row.started ? tr.home.resume : tr.home.startBubble}
              <span aria-hidden className="absolute top-full left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-r-2 border-b-2 border-primary bg-surface" />
            </span>
            {preparing ? (
              <span
                aria-busy="true"
                aria-label={`${tr.home.preparing}: ${title}`}
                className={cn(NODE, 'size-[84px] bg-primary-strong text-[var(--on-strong)] shadow-[0_7px_0_var(--primary-dark)] ring-[10px] ring-primary/20')}
              >
                <Loader2 className="size-9 animate-spin" aria-hidden />
              </span>
            ) : (
              <button
                type="button"
                onClick={onStart}
                aria-label={`${tr.tree.start}: ${title}`}
                data-testid="active-level"
                className={cn(NODE, 'size-[84px] bg-primary-strong text-[var(--on-strong)] shadow-[0_7px_0_var(--primary-dark)] ring-[10px] ring-primary/20')}
              >
                <Play className="size-9 translate-x-0.5 fill-current" aria-hidden />
              </button>
            )}
            <Label side={row.side} title={title} note={tr.tree.activeNote(level.step_count, level.note)} />
          </At>
        </div>
      )
    }
    case 'next':
      return (
        <At side={row.side}>
          <button
            type="button"
            onClick={onNext}
            aria-label={tr.home.nextBranch}
            className={cn(NODE, 'size-16 border-[3px] border-dashed border-primary/70 bg-surface text-primary')}
          >
            <Sprout className="size-7" aria-hidden />
          </button>
          <Label side={row.side} title={tr.home.nextBranch} />
        </At>
      )
    case 'goal':
      return (
        <At side={row.side}>
          <button
            type="button"
            onClick={onGoal}
            aria-label={tr.tree.goalAria}
            className={cn(NODE, 'size-16 border-[3px] border-gold bg-surface shadow-[0_6px_0_var(--line)]')}
          >
            <Flag className="size-7 fill-gold text-gold" aria-hidden />
          </button>
          <Label side={row.side} title={tr.home.goalNode} note={row.topic} />
        </At>
      )
  }
}
