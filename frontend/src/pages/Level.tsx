// /level: soru, şıklar, ipucu, "Bilmiyorum", tek deneme, açıklama, Fidan, kısayollar ve level sonu (UI-4).
// Doğru cevabı, rolü ya da etiketi tahmin eden kod yoktur: doğru şık yalnız cevap yanıtından gelir.
import { ArrowLeft, Lightbulb, Sparkles } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, ApiError, json } from '@/api'
import { LevelSummaryView } from '@/components/LevelSummaryView'
import { Mascot } from '@/components/Mascot'
import { CodeBlock, OptionList } from '@/components/Question'
import { ErrorCard, LoadingCards } from '@/components/StateViews'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Progress } from '@/components/ui/progress'
import { tr } from '@/copy/tr'
import { useCourse } from '@/course'
import { newRequestId } from '@/lib/utils'
import type { AnswerResponse, HintResponse, OptionId, StepPublic } from '@/types'

type Phase = 'intro' | 'question' | 'answered' | 'preparing' | 'summary'

export function Level() {
  const navigate = useNavigate()
  const { courseId, state, loading, error, reload } = useCourse()

  const [stepId, setStepId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>('question')
  const [selected, setSelected] = useState<OptionId | null>(null)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState<string | null>(null)
  const [result, setResult] = useState<AnswerResponse | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const [hintBusy, setHintBusy] = useState(false)
  const [exitOpen, setExitOpen] = useState(false)

  const busy = useRef(false) // aynı anda tek istek
  const requestIds = useRef<Record<string, string>>({}) // tekrar denemede aynı request_id
  const shownAt = useRef<number>(0)

  const steps = useMemo(() => state?.steps ?? [], [state])
  const step: StepPublic | null =
    (stepId ? steps.find((s) => s.id === stepId) : null) ?? steps.find((s) => !s.answered) ?? null

  // Hangi adımdayız: cevap ekranındayken ya da level sonunda adım değişmez.
  useEffect(() => {
    if (phase === 'answered' || phase === 'summary') return
    const next = steps.find((s) => !s.answered) ?? null
    if (!next) return
    if (next.id !== stepId) {
      setStepId(next.id)
      setSelected(null)
      setHint(null)
      setSendError(null)
    }
    if (next.status === 'generating') {
      setPhase('preparing')
    } else if (phase === 'preparing' || next.id !== stepId) {
      setPhase(next.opening_card ? 'intro' : 'question')
      shownAt.current = Date.now()
    }
  }, [steps, stepId, phase])

  const answer = useCallback(
    async (option: OptionId | null) => {
      if (!step || busy.current || phase !== 'question') return
      busy.current = true
      setSending(true)
      setSendError(null)
      const rid = (requestIds.current[step.id] ??= newRequestId())
      try {
        const res = await api<AnswerResponse>(
          `/steps/${encodeURIComponent(step.id)}/answer`,
          json('POST', { option, request_id: rid, duration_ms: Math.max(0, Date.now() - shownAt.current) }),
        )
        setResult(res)
        setPhase('answered')
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) {
          // Zaten cevaplanmış ya da hazır değil: durumu tazele.
          void reload()
        }
        setSendError(e instanceof ApiError && e.status !== 0 ? e.detail : tr.level.retryAnswer)
      } finally {
        busy.current = false
        setSending(false)
      }
    },
    [step, phase, reload],
  )

  const openHint = useCallback(async () => {
    if (!step || hintBusy || hint || phase !== 'question') return
    setHintBusy(true)
    try {
      const res = await api<HintResponse>(`/steps/${encodeURIComponent(step.id)}/hint`, json('POST'))
      setHint(res.hint)
    } catch (e) {
      setSendError(e instanceof ApiError ? e.detail : tr.common.errorUnknown)
    } finally {
      setHintBusy(false)
    }
  }, [step, hintBusy, hint, phase])

  const goOn = useCallback(async () => {
    if (!result) return
    if (result.level_done && result.summary) {
      setPhase('summary')
      void reload()
      return
    }
    setResult(null)
    setStepId(result.next_step_id)
    setSelected(null)
    setHint(null)
    setPhase('preparing')
    await reload()
  }, [result, reload])

  // Klavye: 1-4, Enter, H, Esc. Pencere açıkken ya da yazı alanındayken çalışmaz.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (exitOpen || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (document.querySelector('[role="dialog"]')) return
      if (e.key === 'Escape') {
        e.preventDefault()
        setExitOpen(true)
        return
      }
      if (phase === 'question' && step) {
        const n = Number(e.key)
        if (n >= 1 && n <= step.options.length) {
          e.preventDefault()
          setSelected(step.options[n - 1].id)
          return
        }
        if (e.key === 'h' || e.key === 'H') {
          if (step.has_hint) {
            e.preventDefault()
            void openHint()
          }
          return
        }
      }
      if (e.key === 'Enter') {
        // Odaktaki düğme Enter'ı kendisi işler; ikinci kez tetiklemeyelim.
        if (t && t.tagName === 'BUTTON') return
        e.preventDefault()
        if (e.repeat) return
        if (phase === 'question' && selected) void answer(selected)
        else if (phase === 'answered') void goOn()
        else if (phase === 'intro') setPhase('question')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, step, selected, exitOpen, answer, openHint, goOn])

  if (!courseId) return <Navigate to="/basla" replace />
  if (loading && !state) return <Shell><LoadingCards /></Shell>
  if (error && !state) return <Shell><ErrorCard message={error} onRetry={() => void reload()} /></Shell>
  if (!state) return null
  if (state.status === 'placement') return <Navigate to="/yerlestirme" replace />

  if (phase === 'summary' && result?.summary) {
    return (
      <Shell>
        <LevelSummaryView summary={result.summary} badges={result.new_badges} onDone={() => navigate('/', { replace: true })} />
      </Shell>
    )
  }

  if (!step) {
    return (
      <Shell>
        <Card className="flex flex-col items-center gap-3 p-6 text-center">
          <p className="text-base">{tr.level.noStep}</p>
          <Button onClick={() => navigate('/')}>{tr.level.backToTree}</Button>
        </Card>
      </Shell>
    )
  }

  const total = steps.length || 1
  const position = steps.findIndex((s) => s.id === step.id) + 1

  return (
    <Shell>
      <header className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setExitOpen(true)} aria-label={tr.level.exitButton}>
          <ArrowLeft />
        </Button>
        <Progress value={((position - (phase === 'answered' ? 0 : 1)) / total) * 100} aria-label={tr.level.stepProgress(position, total)} />
        <span className="shrink-0 text-sm font-bold text-muted">{tr.level.stepProgress(position, total)}</span>
      </header>

      {phase === 'preparing' && (
        <Card className="flex flex-col items-center gap-3 p-8 text-center" aria-live="polite" aria-busy="true">
          <Mascot pose="growing" size={104} />
          <p className="text-lg font-extrabold">{tr.level.preparing}</p>
          <p className="text-base text-muted">{tr.level.preparingText}</p>
        </Card>
      )}

      {phase === 'intro' && step.opening_card && (
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-lg font-extrabold">{tr.level.openingCardTitle}</h2>
          <p className="whitespace-pre-wrap text-base">{step.opening_card}</p>
          <Button block onClick={() => setPhase('question')} autoFocus>
            {tr.level.openingCardContinue}
          </Button>
        </Card>
      )}

      {(phase === 'question' || phase === 'answered') && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-muted">{step.concept_name}</span>
            {step.prepared && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1 text-sm font-bold text-text" data-testid="prepared-badge">
                <Sparkles className="size-4 text-primary" aria-hidden />
                {tr.common.preparedBadge}
              </span>
            )}
          </div>
          <h1 className="text-lg font-extrabold">{step.question || tr.level.question}</h1>
          {step.code && <CodeBlock code={step.code} />}
          <OptionList
            options={step.options}
            selected={phase === 'answered' ? (result?.chosen_option ?? null) : selected}
            onSelect={setSelected}
            disabled={phase !== 'question' || sending}
            correctOption={phase === 'answered' ? result?.correct_option : null}
            chosen={phase === 'answered' ? result?.chosen_option : null}
          />

          {hint && phase === 'question' && (
            <div className="flex items-start gap-3" role="note" aria-live="polite">
              <Mascot pose="thinking" size={64} />
              <Card className="relative flex-1 p-4">
                <p className="whitespace-pre-wrap text-base">{hint}</p>
              </Card>
            </div>
          )}

          {phase === 'answered' && result && <Feedback result={result} />}

          {sendError && (
            <p role="alert" className="rounded-xl border-2 border-error bg-surface p-3 text-sm">
              {sendError}
            </p>
          )}

          <div className="sticky bottom-0 -mx-4 mt-2 flex flex-col gap-3 border-t-2 border-line bg-bg px-4 py-4">
            {phase === 'question' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Button variant="secondary" onClick={() => void openHint()} disabled={!step.has_hint || !!hint || hintBusy || sending}>
                    <Lightbulb aria-hidden />
                    {tr.level.hint}
                  </Button>
                  <Button variant="secondary" onClick={() => void answer(null)} disabled={sending}>
                    {tr.level.dontKnow}
                  </Button>
                </div>
                <Button block onClick={() => selected && void answer(selected)} disabled={!selected || sending} data-testid="answer-button">
                  {sending ? tr.level.sending : tr.level.answer}
                </Button>
                <p className="hidden text-center text-sm text-muted lg:block">{tr.level.shortcuts}</p>
              </>
            ) : (
              <Button block variant={result?.correct ? 'success' : 'primary'} onClick={() => void goOn()} autoFocus data-testid="continue-button">
                {result?.level_done ? tr.level.finish : tr.level.continue}
              </Button>
            )}
          </div>
        </section>
      )}

      <Dialog open={exitOpen} onOpenChange={setExitOpen}>
        <DialogContent>
          <DialogTitle>{tr.level.exitTitle}</DialogTitle>
          <DialogDescription>{tr.level.exitText}</DialogDescription>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => setExitOpen(false)}>
              {tr.common.cancel}
            </Button>
            <Button variant="danger" onClick={() => navigate('/')}>
              {tr.level.exitConfirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Shell>
  )
}

function Feedback({ result }: { result: AnswerResponse }) {
  const correctText = result.output
  return (
    <div className="flex items-start gap-3" aria-live="polite" data-testid="feedback">
      <Mascot pose={result.correct ? 'happy' : 'encourage'} size={72} />
      <Card className="flex flex-1 flex-col gap-2 p-4">
        {result.correct ? (
          <p className="text-lg font-extrabold">{tr.level.correct}</p>
        ) : (
          <p className="text-base font-extrabold">
            {result.gave_up ? tr.level.gaveUp : tr.level.wrongPrefix}{' '}
            <code className="whitespace-pre-wrap rounded-md bg-surface-2 px-1.5 py-0.5 font-mono">{correctText}</code>
          </p>
        )}
        <p className="whitespace-pre-wrap text-base">{result.explanation}</p>
      </Card>
    </div>
  )
}

function Shell({ children }: { children: ReactNode }) {
  return <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col gap-5 px-4 pt-4">{children}</main>
}
