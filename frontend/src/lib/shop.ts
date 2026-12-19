// Token mağazası: bakiye, ürünler, kuşanılanlar. Tek önbellek; alımdan sonra bütün ekranlar yenilenir.
import { useEffect, useSyncExternalStore } from 'react'
import { api, json } from '@/api'

export interface ShopItem {
  kind: 'title' | 'avatar'
  key: string
  name: string | null
  price: number
  owned: boolean
  equipped: boolean
}

export interface Shop {
  tokens: number
  earned: number
  from_answers: number
  from_badges: number
  correct_reward: number
  perfect_bonus: number
  spent: number
  title: string | null
  avatar: string
  step_count: number | null
  badge_rewards: Record<string, number>
  items: ShopItem[]
}

let current: Shop | null = null
let pending: Promise<void> | null = null
const listeners = new Set<() => void>()

function set(s: Shop | null) {
  current = s
  listeners.forEach((l) => l())
}

export function refreshShop(): Promise<void> {
  pending ??= api<Shop>('/api/shop')
    .then(set, () => undefined)
    .finally(() => {
      pending = null
    })
  return pending
}

export function resetShop(): void {
  set(null)
}

export async function shopAction(path: '/api/shop/buy' | '/api/shop/equip' | '/api/settings/step-count', body: unknown): Promise<Shop> {
  const s = await api<Shop>(path, json('POST', body))
  set(s)
  return s
}

/** Mağaza verisi; `key` değişince (ör. XP arttı, rozet gelmiş olabilir) yeniden okunur. */
export function useShop(key: unknown = null): Shop | null {
  const shop = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
  useEffect(() => {
    void refreshShop()
  }, [key])
  return shop
}

/** Bir level'ın kazandırdığı token: doğru cevaplar, hatasızsa bonus, yeni rozetler. */
export function levelTokens(shop: Shop | null, correct: number, total: number, badgeKeys: string[]): number {
  const perCorrect = shop?.correct_reward ?? 2
  const bonus = total > 0 && correct >= total ? shop?.perfect_bonus ?? 5 : 0
  return correct * perCorrect + bonus + badgeKeys.reduce((n, k) => n + rewardOf(shop, k), 0)
}

export function rewardOf(shop: Shop | null, badgeKey: string): number {
  return shop?.badge_rewards?.[badgeKey] ?? 10
}
