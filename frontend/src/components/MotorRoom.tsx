// Motor Odası: tek bileşen, üç yerde (UI-7). Bilgisayarda sağ panel, telefonda alt çekmece, bir de /motor.
// Asıl koruma sunucudaki 403'tür; arayüz yalnız can_view_trace true iken düğmeyi çizer.
import { Cpu, EyeOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { api, ApiError } from '@/api'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'
import { useMediaQuery, WIDE } from '@/lib/useMediaQuery'
import type { TraceItem } from '@/types'
import { ErrorCard, LoadingCards } from './StateViews'
import { Button } from './ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from './ui/sheet'

const TRACE_POLL_MS = 3000

function byTime(a: TraceItem, b: TraceItem): number {
  return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
}

export function TraceList({ active = true }: { active?: boolean }) {
  const [items, setItems] = useState<TraceItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const data = await api<TraceItem[]>('/trace?since=0')
      setItems([...data].sort(byTime))
      setError(null)
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) setError(tr.motor.forbidden)
      else setError(e instanceof ApiError ? e.detail : tr.common.errorUnknown)
    }
  }, [])

  useEffect(() => {
    if (!active) return
    void load()
    const t = window.setInterval(() => void load(), TRACE_POLL_MS)
    return () => window.clearInterval(t)
  }, [active, load])

  if (error) return <ErrorCard message={error} onRetry={() => void load()} />
  if (!items) return <LoadingCards count={3} />
  if (items.length === 0) return <p className="text-base text-muted">{tr.motor.empty}</p>

  return (
    <ol className="flex flex-col gap-3" aria-live="polite">
      {items.map((t) => (
        <li key={t.id} className="rounded-2xl border-2 border-line bg-surface p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={cn(
                'rounded-full px-2.5 py-0.5 font-bold',
                t.kind === 'reject' || t.kind === 'error' ? 'bg-surface-2 text-text ring-2 ring-error' : 'bg-surface-2 text-text',
              )}
            >
              {tr.motor.kinds[t.kind] ?? t.kind}
            </span>
            {t.sensitive && <span className="text-muted">{tr.motor.sensitive}</span>}
            <time className="ml-auto text-muted" dateTime={t.created_at}>
              {new Date(t.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-base">{t.text}</p>
          {t.hidden ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted">
              <EyeOff className="size-4" aria-hidden />
              {tr.motor.hidden}
            </p>
          ) : (
            t.payload && (
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-bold text-primary">{tr.motor.payload}</summary>
                <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-surface-2 p-3 font-mono text-sm">
                  {JSON.stringify(t.payload, null, 2)}
                </pre>
              </details>
            )
          )}
        </li>
      ))}
    </ol>
  )
}

/** Üst çubuktaki simge düğmesi. Bilgisayarda sağdan panel, telefonda alttan çekmece açar. */
export function MotorButton() {
  const wide = useMediaQuery(WIDE)
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={tr.topbar.motor} title={tr.topbar.motor} data-testid="motor-button">
          <Cpu />
        </Button>
      </SheetTrigger>
      <SheetContent side={wide ? 'right' : 'bottom'} aria-describedby="motor-desc">
        <div className="border-b-2 border-line p-5 pr-14">
          <SheetTitle>{tr.motor.title}</SheetTitle>
          <SheetDescription id="motor-desc">{tr.motor.subtitle}</SheetDescription>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          <TraceList active={open} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
