// Ana sayfa (UI-3): öğrenme yolu kuralları ve selamlama kartları.
import { screen } from '@testing-library/react'
import stateExample from '@contracts/examples/state.json'
import { buildPath } from '@/components/LearningPath'
import { resetMock } from '@/mock'
import { Tree } from '@/pages/Tree'
import type { LevelNode, StateResponse } from '@/types'
import { login, renderAt } from './helpers'

const base = stateExample as unknown as StateResponse

function withDone(n: number): StateResponse {
  const done: LevelNode[] = Array.from({ length: n }, (_, i) => ({
    seq: i + 1, title: `L${i + 1}`, note: '', status: 'done', side: i % 2 ? 'right' : 'left',
    step_count: 2, correct: 2, xp_earned: 10,
  }))
  const active: LevelNode = { seq: n + 1, title: 'Aktif', note: 'not', status: 'active', side: 'center', step_count: 2, correct: 0, xp_earned: 0 }
  return { ...base, levels: [...done, active] }
}

describe('öğrenme yolu', () => {
  beforeEach(() => resetMock())

  it('gelecek level çizilmez: aktiften sonra yalnız tek sonraki dal ve hedef gelir', () => {
    const { rows } = buildPath(withDone(3), false)
    const kinds = rows.map((r) => r.kind)
    expect(kinds).toEqual(['done', 'done', 'done', 'active', 'next', 'goal'])
  })

  it('konumu sunucudan gelen side belirler', () => {
    const s = withDone(2)
    const { rows } = buildPath(s, false)
    expect(rows.slice(0, 3).map((r) => r.side)).toEqual(s.levels.map((l) => l.side))
  })

  it('beşten fazla eski level katlanır, istenince açılır', () => {
    const closed = buildPath(withDone(8), false)
    expect(closed.hidden).toBe(3)
    expect(closed.rows.filter((r) => r.kind === 'done')).toHaveLength(5)
    const open = buildPath(withDone(8), true)
    expect(open.hidden).toBe(0)
    expect(open.rows.filter((r) => r.kind === 'done')).toHaveLength(8)
  })

  it('ana sayfada selamlama, Devam et kartı ve yol var; Fidan yok', async () => {
    login('student')
    renderAt('/', [{ path: '/', element: <Tree /> }])
    await screen.findByTestId('tree')
    expect(screen.getByText(/Merhaba,/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Sıradaki level' })).toBeInTheDocument()
    expect(screen.getByLabelText('Sonraki dal cevaplarınla şekillenecek')).toBeInTheDocument()
    expect(screen.queryByLabelText(/Fidan/)).toBeNull()
  })
})

describe('rozet yazıları', () => {
  it('belirtme ekini sayının okunuşuna göre seçer', async () => {
    const { tr } = await import('@/copy/tr')
    expect(tr.account.collectionOf(7, 12)).toBe("12 rozetin 7'sini kazandın")
    expect(tr.account.collectionOf(6, 12)).toBe("12 rozetin 6'sını kazandın")
    expect(tr.account.collectionOf(3, 12)).toBe("12 rozetin 3'ünü kazandın")
    expect(tr.account.collectionOf(10, 12)).toBe("12 rozetin 10'unu kazandın")
    expect(tr.account.collectionOf(0, 12)).toBe("12 rozetin 0'ını kazandın")
    expect(tr.account.left(1, 'level')).toBe('1 level kaldı')
  })
})
