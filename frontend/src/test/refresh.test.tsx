import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import stateJson from '@contracts/examples/state.json'
import { setFetcher } from '@/api'
import { TraceList } from '@/components/MotorRoom'
import { tr } from '@/copy/tr'
import { CourseProvider, POLL_MS, useCourse } from '@/course'
import { Placement } from '@/pages/Placement'
import type { StateResponse } from '@/types'
import { login, renderAt } from './helpers'

const state = stateJson as StateResponse

afterEach(() => {
  vi.useRealTimers()
  setFetcher(null)
})

it('kaydedilen yerleştirmenin tekrarı 409 dönünce ağaca gider', async () => {
  login('student', state.course_id)
  const placement = [{ id: 'p1', step: state.active_steps[0].step, note: '' }]
  let saved = false
  setFetcher(async (url) => {
    if (url.endsWith('/placement')) {
      if (saved) return Response.json({ detail: '409' }, { status: 409 })
      saved = true
      throw new TypeError()
    }
    return Response.json(saved ? state : { ...state, status: 'placement', placement })
  })
  renderAt('/yerlestirme', [
    { path: '/yerlestirme', element: <Placement /> },
    { path: '/', element: <p>home</p> },
  ])
  fireEvent.click(await screen.findByText(tr.placement.dontKnow))
  fireEvent.click(await screen.findByText(tr.common.retry))
  expect(await screen.findByText('home')).toBeInTheDocument()
})

function pendingCourse() {
  login('jury', state.course_id)
  let finish!: (response: Response) => void
  const pending = new Promise<Response>((resolve) => { finish = resolve })
  setFetcher(() => pending)
  const { result } = renderHook(useCourse, { wrapper: CourseProvider })
  return { result, finish: () => finish(Response.json(state)) }
}

it('bekleyen yenilemeler tek ek sorgunun sonucunu alır', async () => {
  const { result, finish } = pendingCourse()
  const fresh = { ...state, xp: 100 }
  const fetch = vi.fn(async () => Response.json(fresh))
  setFetcher(fetch)
  await act(async () => {
    const both = Promise.all([result.current.reload(), result.current.reload()])
    finish()
    expect(await both).toEqual([fresh, fresh])
  })
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(result.current.state).toEqual(fresh)
})

it.each(['aynı', 'yeni'])('%s kursta gecikmiş yanıt ilerlemeyi ezmez, üretim bitince yenileme durur', async (course) => {
  vi.useFakeTimers()
  const { result, finish } = pendingCourse()
  const ready = { ...state, course_id: course === 'aynı' ? state.course_id : 'new', xp: 100 }
  const generating: StateResponse = {
    ...ready, active_steps: [{ ...state.active_steps[0], answered: false, status: 'generating', step: null }],
  }
  setFetcher(async () => Response.json(generating))
  await act(async () => result.current.setState(generating))
  await act(async () => finish())
  expect(result.current.state).toEqual(generating)
  const fetch = vi.fn(async () => Response.json(ready))
  setFetcher(fetch)
  await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS) })
  expect(result.current.state).toEqual(ready)
  await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS) })
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('500 sonrası izleri alır, gizli izi yerinde açar ve geçmişi tekrar taramaz', async () => {
  vi.useFakeTimers()
  const cursors: number[] = []
  let hidden = true
  setFetcher(async (url) => {
    const since = Number(url.split('since=')[1])
    cursors.push(since)
    return Response.json(Array.from({ length: 501 }, (_, i) => ({
      id: i + 1, kind: 'reject', text: hidden && !i ? 'hidden' : 'event-' + (i + 1),
      hidden: hidden && !i, created_at: '2026-01-01',
    })).slice(since, since + 500))
  })
  await act(async () => { render(<TraceList />) })
  expect(document.body.textContent).toContain('event-501')
  hidden = false
  await act(async () => { await vi.advanceTimersByTimeAsync(3000) })
  expect(document.body.textContent).not.toContain('hidden')
  expect(document.querySelectorAll('li')).toHaveLength(501)
  cursors.length = 0
  await act(async () => { await vi.advanceTimersByTimeAsync(3000) })
  expect(cursors).toEqual([501])
})
