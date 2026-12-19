import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { setFetcher } from '@/api'
import { tr } from '@/copy/tr'
import { CourseProvider } from '@/course'
import { resetShop } from '@/lib/shop'
import { Shop } from '@/pages/Shop'
import { ThemeProvider } from '@/theme'

const base = {
  tokens: 20, earned: 20, spent: 0, title: null, avatar: 'sprout', step_count: 2, badge_rewards: {},
  items: [
    { kind: 'avatar', key: 'sprout', name: null, price: 0, owned: true, equipped: true },
    { kind: 'avatar', key: 'crown', name: null, price: 50, owned: false, equipped: false },
    { kind: 'title', key: 'robot', name: 'Robot', price: 20, owned: false, equipped: false },
  ],
}

afterEach(() => {
  cleanup()
  setFetcher(null)
  resetShop()
})

it('yetecek tokenla ön ad alır, yetmeyen ürünün düğmesi kapalıdır', async () => {
  const calls: string[] = []
  setFetcher(async (url, init) => {
    calls.push(`${init.method ?? 'GET'} ${url}`)
    const body = url === '/api/shop/buy'
      ? { ...base, tokens: 0, spent: 20, title: 'Robot', items: base.items.map((i) => (i.key === 'robot' ? { ...i, owned: true, equipped: true } : i)) }
      : url === '/api/shop' ? base : { detail: 'x' }
    return new Response(JSON.stringify(body), { status: url.startsWith('/api/shop') ? 200 : 404 })
  })
  render(<ThemeProvider><MemoryRouter><CourseProvider><Shop /></CourseProvider></MemoryRouter></ThemeProvider>)
  const buy = await screen.findByRole('button', { name: `Robot: ${tr.shop.buy(20)}` })
  expect((screen.getByRole('button', { name: `${tr.account.avatars.crown}: ${tr.shop.buy(50)}` }) as HTMLButtonElement).disabled).toBe(true)
  fireEvent.click(buy)
  await screen.findByText(tr.shop.bought('Robot'))
  expect(calls).toContain('POST /api/shop/buy')
  expect(screen.getByText(tr.account.tokens(0))).toBeTruthy()
})
