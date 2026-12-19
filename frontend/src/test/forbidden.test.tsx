// UI-11: yasak söz testi. tr.ts (Motor Odası hariç) ve sahte veriyle çizilen öğrenci ekranlarında
// "yanılgı", "misconception", "hata yaptın" ve catalog.py'deki 17 etiket adı geçmez.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import answerEnd from '@contracts/examples/answer_level_end.json'
import { LevelSummaryView } from '@/components/LevelSummaryView'
import { tr } from '@/copy/tr'
import { Level } from '@/pages/Level'
import { Login } from '@/pages/Login'
import { Placement } from '@/pages/Placement'
import { Start } from '@/pages/Start'
import { Tree } from '@/pages/Tree'
import { ThemeProvider } from '@/theme'
import type { AnswerResponse } from '@/types'
import { login, renderAt } from './helpers'
import { resetMock } from '@/mock'
import { MemoryRouter } from 'react-router-dom'

const catalog = readFileSync(path.resolve(import.meta.dirname, '../../../contracts/catalog.py'), 'utf8')
const TAGS = [...catalog.matchAll(/^ {4}"([a-z_]+)": "/gm)].map((m) => m[1])
const PHRASES = ['yanılgı', 'yanilgi', 'misconception', 'hata yaptın', 'hata yaptin']

function forbiddenIn(text: string): string[] {
  const t = text.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase()
  const found = PHRASES.filter((p) => t.includes(p))
  for (const tag of TAGS) if (new RegExp(`(?<![a-z0-9_])${tag}(?![a-z0-9_])`).test(t)) found.push(tag)
  return found
}

/** tr nesnesindeki bütün metinleri toplar; fonksiyonları örnek değerlerle çağırır. */
function collect(v: unknown, out: string[]): void {
  if (typeof v === 'string') out.push(v)
  else if (typeof v === 'function') out.push(String((v as (...a: unknown[]) => unknown)(1, 2, 3)), String((v as (...a: unknown[]) => unknown)('x', 'y')))
  else if (Array.isArray(v)) v.forEach((x) => collect(x, out))
  else if (v && typeof v === 'object') Object.values(v).forEach((x) => collect(x, out))
}

describe('yasak söz testi', () => {
  it('catalog.py içinde 17 etiket bulur', () => {
    expect(TAGS).toHaveLength(17)
    expect(TAGS).toContain('mutable_default')
    expect(TAGS).toContain('inplace_returns_none')
  })

  it('tr.ts (Motor Odası hariç) temiz', () => {
    const { motor: _motor, ...student } = tr
    const texts: string[] = []
    collect(student, texts)
    expect(texts.length).toBeGreaterThan(100)
    const bad = texts.filter((t) => forbiddenIn(t).length > 0)
    expect(bad).toEqual([])
  })

  it('denetim gerçekten yakalıyor', () => {
    expect(forbiddenIn('mutable_default yanılgın var')).toEqual(expect.arrayContaining(['mutable_default']))
    expect(forbiddenIn('Hata yaptın')).toContain('hata yaptın')
  })

  it('giriş ve konu ekranları temiz', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </ThemeProvider>,
    )
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
  })

  it('ağaç ekranı temiz', async () => {
    login('student')
    renderAt('/', [{ path: '/', element: <Tree /> }])
    await screen.findByTestId('tree')
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
  })

  it('soru, geri bildirim ve level sonu temiz', async () => {
    login('student')
    renderAt('/level', [{ path: '/level', element: <Level /> }])
    const user = userEvent.setup()
    await screen.findByTestId('code')
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
    await user.click(screen.getAllByRole('radio')[0])
    await user.click(screen.getByTestId('answer-button'))
    await screen.findByTestId('feedback')
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
    await user.click(screen.getByTestId('continue-button'))
    await screen.findByTestId('level-summary')
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
  })

  it('level sonu bileşeni örnek veriyle temiz', () => {
    const a = answerEnd as AnswerResponse
    render(
      <ThemeProvider>
        <LevelSummaryView summary={a.summary!} badges={a.new_badges} onDone={() => {}} />
      </ThemeProvider>,
    )
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
  })

  it('konu ve yerleştirme ekranları temiz', async () => {
    login('student', null)
    renderAt('/basla', [{ path: '/basla', element: <Start /> }])
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: tr.start.submit }))
    // Kurs açılınca yerleştirme sayfasına gider; ayrıca çiz.
    resetMock('student')
  })

  it('yerleştirme ekranı temiz', async () => {
    login('student')
    const { mockFetch } = await import('@/mock')
    await mockFetch('/api/courses', { method: 'POST', body: JSON.stringify({ topic: 'x', step_count: 2 }), headers: { Authorization: 'Bearer t' } })
    renderAt('/yerlestirme', [{ path: '/yerlestirme', element: <Placement /> }])
    await screen.findByTestId('code')
    expect(screen.getByText(tr.common.aiPrepared)).toBeInTheDocument()
    expect(forbiddenIn(document.body.textContent ?? '')).toEqual([])
  })
})
