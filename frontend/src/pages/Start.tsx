// /basla: konu ve level uzunluğu (UI-5).
import { Check } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError, json } from '@/api'
import { Mascot } from '@/components/Mascot'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { tr } from '@/copy/tr'
import { useCourse } from '@/course'
import { cn } from '@/lib/utils'
import type { CourseRequest, StateResponse } from '@/types'

export function Start() {
  const navigate = useNavigate()
  const { setState } = useCourse()
  const [topic, setTopic] = useState<string>(tr.start.topicDefault)
  const [steps, setSteps] = useState<CourseRequest['step_count']>(2)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const t = topic.trim()
    if (busy || !t) return
    setBusy(true)
    setError(null)
    try {
      const s = await api<StateResponse>('/courses', json('POST', { topic: t.slice(0, 200), step_count: steps }))
      setState(s)
      navigate(s.status === 'placement' ? '/yerlestirme' : '/', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : tr.common.errorUnknown)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-4 py-8">
      <div className="flex items-center gap-3">
        <Mascot pose="idle" size={64} />
        <h1 className="text-2xl font-extrabold">{tr.start.title}</h1>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-6">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">{tr.start.topicLabel}</span>
          <input
            className="h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-base text-text placeholder:text-muted focus:border-primary"
            value={topic}
            maxLength={200}
            placeholder={tr.start.topicPlaceholder}
            onChange={(e) => setTopic(e.target.value)}
          />
          <span className="text-sm text-muted">{tr.start.topicHelp}</span>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-sm font-bold">{tr.start.lengthLabel}</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {tr.start.lengths.map((l) => {
              const on = steps === l.value
              return (
                <button
                  key={l.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setSteps(l.value)}
                  className={cn(
                    'relative flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 bg-surface p-2 text-center',
                    on ? 'border-primary' : 'border-line',
                  )}
                >
                  {on && <Check className="absolute right-2 top-2 size-4 text-primary" aria-hidden />}
                  <span className="text-base font-extrabold">{l.title}</span>
                  <span className="text-sm text-muted">{l.detail}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        {error && (
          <Card role="alert" className="border-error p-3 text-sm">
            {error}
          </Card>
        )}
        <Button type="submit" block disabled={busy || !topic.trim()}>
          {busy ? tr.start.submitting : tr.start.submit}
        </Button>
      </form>
    </main>
  )
}
