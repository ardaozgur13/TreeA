// /yerlestirme: 4 kısa soru, "AI ile önceden üretildi" etiketiyle (UI-5). Burada geri bildirim yok.
import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, ApiError, json } from '@/api'
import { CodeBlock, OptionList } from '@/components/Question'
import { ErrorCard, LoadingCards } from '@/components/StateViews'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { tr } from '@/copy/tr'
import { useCourse } from '@/course'
import type { PlacementAnswer, StateResponse } from '@/types'

export function Placement() {
  const navigate = useNavigate()
  const { state, loading, error, reload, setState, courseId } = useCourse()
  const [i, setI] = useState(0)
  const [answers, setAnswers] = useState<PlacementAnswer[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)

  if (!courseId) return <Navigate to="/basla" replace />
  if (loading && !state) return <main className="mx-auto max-w-xl px-4 py-8"><LoadingCards /></main>
  if (error && !state) return <main className="mx-auto max-w-xl px-4 py-8"><ErrorCard message={error} onRetry={() => void reload()} /></main>
  if (!state) return null
  if (state.status !== 'placement' || state.placement.length === 0) return <Navigate to="/" replace />

  const items = state.placement
  const item = items[Math.min(i, items.length - 1)]
  const last = i >= items.length - 1

  async function send(all: PlacementAnswer[]) {
    setBusy(true)
    setSendError(null)
    try {
      const s = await api<StateResponse>(`/courses/${encodeURIComponent(state!.course_id)}/placement`, json('POST', { answers: all }))
      setState(s)
      navigate('/', { replace: true })
    } catch (e) {
      if (e instanceof ApiError && e.status === 409 && (await reload())?.status === 'active') return
      setSendError(e instanceof ApiError ? e.detail : tr.common.errorUnknown)
    } finally {
      setBusy(false)
    }
  }

  function next(option: string | null) {
    if (busy) return
    const all = [...answers.filter((a) => a.id !== item.id), { id: item.id, answer_option: option }]
    setAnswers(all)
    setSelected(null)
    if (last) void send(all)
    else setI(i + 1)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-4 py-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-extrabold">{tr.placement.title}</h1>
        <p className="text-base text-muted">{tr.placement.subtitle}</p>
        <div className="flex items-center gap-3">
          <Progress value={((i + (busy ? 1 : 0)) / items.length) * 100} aria-label={tr.placement.progress(i + 1, items.length)} />
          <span className="shrink-0 text-base font-bold whitespace-nowrap text-muted">
            {i + 1} / {items.length}
          </span>
        </div>
      </header>

      <section className="flex flex-col gap-4" aria-live="polite">
        <div className="flex flex-wrap items-center gap-2">
          {item.note && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-sm font-bold text-text">
              <Sparkles className="size-4 text-primary" aria-hidden />
              {item.note}
            </span>
          )}
        </div>
        <h2 className="text-2xl font-extrabold">{item.step.prompt || tr.placement.question}</h2>
        <CodeBlock code={item.step.code} />
        <OptionList options={item.step.options} selected={selected} onSelect={setSelected} disabled={busy} />
      </section>

      {sendError && <ErrorCard message={sendError} onRetry={() => void send(answers)} />}

      <div className="mt-auto grid grid-cols-2 gap-3 pb-4">
        <Button variant="secondary" onClick={() => next(null)} disabled={busy}>
          {tr.placement.dontKnow}
        </Button>
        <Button onClick={() => selected && next(selected)} disabled={busy || !selected}>
          {busy ? tr.placement.sending : last ? tr.placement.finish : tr.placement.next}
        </Button>
      </div>
    </main>
  )
}
