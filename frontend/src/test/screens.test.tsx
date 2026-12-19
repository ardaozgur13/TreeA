// Motor Odası yetkisi, çift gönderim ve tekrar denemede aynı request_id.
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Outlet } from 'react-router-dom'
import { setFetcher } from '@/api'
import { TopBar } from '@/components/TopBar'
import { useCourse } from '@/course'
import { mockFetch } from '@/mock'
import { Level } from '@/pages/Level'
import { Motor } from '@/pages/Motor'
import { Tree } from '@/pages/Tree'
import { login, renderAt } from './helpers'

function ShellLike() {
  const { state, canViewTrace } = useCourse()
  return (
    <>
      <TopBar avatar="owl" name="x" xp={state?.xp ?? 0} canViewTrace={canViewTrace} />
      <Tree />
      <Outlet />
    </>
  )
}

describe('Motor Odası düğmesi', () => {
  it('can_view_trace false iken sayfada hiç yok', async () => {
    login('student')
    renderAt('/', [{ path: '/', element: <ShellLike /> }])
    await screen.findByTestId('tree')
    expect(screen.queryByTestId('motor-button')).toBeNull()
    expect(screen.queryByLabelText('Motor Odası')).toBeNull()
  })

  it('jüri için görünür', async () => {
    login('jury')
    renderAt('/', [{ path: '/', element: <ShellLike /> }])
    await screen.findByTestId('tree')
    expect(await screen.findByTestId('motor-button')).toBeInTheDocument()
  })

  it('yetkisiz /motor isteği / sayfasına döner', async () => {
    login('student')
    renderAt('/motor', [
      { path: '/motor', element: <Motor /> },
      { path: '/', element: <p data-testid="home">home</p> },
    ])
    expect(await screen.findByTestId('home')).toBeInTheDocument()
  })
})

describe('cevap gönderimi', () => {
  it('iki kez basınca tek istek gider', async () => {
    login('student')
    const calls: string[] = []
    setFetcher(async (url, init) => {
      if (url.includes('/answer')) calls.push(String(init.body))
      return mockFetch(url, init)
    })
    renderAt('/level', [{ path: '/level', element: <Level /> }])
    const user = userEvent.setup()
    await screen.findByTestId('code')
    await user.click(screen.getAllByRole('radio')[1])
    const btn = screen.getByTestId('answer-button')
    await user.dblClick(btn)
    await screen.findByTestId('feedback')
    expect(calls).toHaveLength(1)
  })

  it('hata sonrası tekrar denemede aynı request_id kullanılır', async () => {
    login('student')
    const ids: string[] = []
    let fail = true
    setFetcher(async (url, init) => {
      if (url.includes('/answer')) {
        ids.push(JSON.parse(String(init.body)).request_id)
        if (fail) {
          fail = false
          throw new TypeError('ağ yok')
        }
      }
      return mockFetch(url, init)
    })
    renderAt('/level', [{ path: '/level', element: <Level /> }])
    const user = userEvent.setup()
    await screen.findByTestId('code')
    await user.click(screen.getAllByRole('radio')[0])
    await user.click(screen.getByTestId('answer-button'))
    await screen.findByRole('alert')
    await user.click(screen.getByTestId('answer-button'))
    await screen.findByTestId('feedback')
    expect(ids).toHaveLength(2)
    expect(ids[0]).toBe(ids[1])
  })

  it('klavyeyle çözülür: 1-4 ve Enter', async () => {
    login('student')
    renderAt('/level', [{ path: '/level', element: <Level /> }])
    const user = userEvent.setup()
    await screen.findByTestId('code')
    await user.keyboard('2')
    await waitFor(() => expect(screen.getAllByRole('radio')[1]).toHaveAttribute('aria-checked', 'true'))
    await user.keyboard('{Enter}')
    expect(await screen.findByTestId('feedback')).toBeInTheDocument()
  })
})
