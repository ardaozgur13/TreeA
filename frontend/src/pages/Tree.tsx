// /: ağaç sayfası (UI-3). Fidan bu sayfada yok. 1024 px üstünde sağda ilerleme ve son rozetler (UI-10).
import { Award } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '@/api'
import { Leaves } from '@/components/Leaves'
import { EmptyCard, ErrorCard, LoadingCards } from '@/components/StateViews'
import { TreeView } from '@/components/TreeView'
import { Card } from '@/components/ui/card'
import { SnowGround, Snowflakes } from '@/components/Winter'
import { tr } from '@/copy/tr'
import { useCourse } from '@/course'
import { useMediaQuery, WIDE } from '@/lib/useMediaQuery'
import type { Badge, ConceptView, ProfileResponse } from '@/types'

export function Tree() {
  const navigate = useNavigate()
  const { courseId, state, loading, error, reload } = useCourse()

  if (!courseId) return <Navigate to="/basla" replace />
  if (loading && !state) return <div className="mx-auto max-w-[480px] p-4"><LoadingCards count={4} /></div>
  if (error && !state) return <div className="mx-auto max-w-[480px] p-4"><ErrorCard message={error} onRetry={() => void reload()} /></div>
  if (!state) return null
  if (state.status === 'placement') return <Navigate to="/yerlestirme" replace />

  const noLevels = state.levels.length === 0

  return (
    <div className="flex w-full gap-6 lg:items-start">
      <section className="relative min-w-0 flex-1 px-4 pt-4" aria-label={tr.tree.title}>
        <Snowflakes />
        <h1 className="sr-only">{tr.tree.title}</h1>
        {!state.supported ? (
          <EmptyCard title={tr.start.unsupportedTitle}>
            <p>{tr.start.unsupportedText}</p>
            <ul className="mt-3 flex flex-col gap-1 text-left text-text">
              {state.concepts.map((c) => (
                <li key={c.key}>{c.name}</li>
              ))}
            </ul>
          </EmptyCard>
        ) : (
          <>
            {noLevels && (
              <div className="mx-auto mb-2 max-w-[480px]">
                <EmptyCard title={tr.tree.emptyTitle}>{tr.tree.emptyText}</EmptyCard>
              </div>
            )}
            <TreeView state={state} onStart={() => navigate('/level')} onGoal={() => navigate('/ilerleme')} />
          </>
        )}
        <div className="mx-auto max-w-[480px]">
          <SnowGround />
        </div>
      </section>
      <WideAside concepts={state.concepts} />
    </div>
  )
}

/** Geniş ekranda sağ sütun: kavram yaprakları ve son rozetler. */
function WideAside({ concepts }: { concepts: ConceptView[] }) {
  const wide = useMediaQuery(WIDE)
  const [badges, setBadges] = useState<Badge[] | null>(null)

  useEffect(() => {
    if (!wide) return
    let alive = true
    api<ProfileResponse>('/me/profile')
      .then((p) => alive && setBadges(p.badges))
      .catch(() => alive && setBadges([]))
    return () => {
      alive = false
    }
  }, [wide])

  if (!wide) return null
  const recent = (badges ?? [])
    .filter((b) => b.earned)
    .sort((a, b) => new Date(b.earned_at ?? 0).getTime() - new Date(a.earned_at ?? 0).getTime())
    .slice(0, 3)

  return (
    <aside className="sticky top-20 hidden w-80 shrink-0 flex-col gap-4 py-4 pr-4 lg:flex" data-testid="wide-aside">
      <Card className="p-5">
        <h2 className="mb-3 text-lg font-extrabold">{tr.side.progress}</h2>
        <ul className="flex flex-col gap-2.5">
          {concepts.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-2">
              <span className="truncate text-base">{c.name}</span>
              <Leaves level={c.leaf_level} showLabel={false} size="sm" />
            </li>
          ))}
        </ul>
        <Link to="/ilerleme" className="mt-4 inline-block text-sm font-bold text-primary">
          {tr.side.allProgress}
        </Link>
      </Card>
      <Card className="p-5">
        <h2 className="mb-3 text-lg font-extrabold">{tr.side.recentBadges}</h2>
        {badges && recent.length === 0 && <p className="text-sm text-muted">{tr.side.noBadges}</p>}
        <ul className="flex flex-col gap-2">
          {recent.map((b) => (
            <li key={b.key} className="flex items-center gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-surface-2">
                <Award className="size-5 text-gold" aria-hidden />
              </span>
              <span>
                <span className="block text-base font-bold">{b.name}</span>
                <span className="block text-sm text-muted">{b.description}</span>
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </aside>
  )
}
