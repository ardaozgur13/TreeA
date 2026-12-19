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

export function rewardOf(shop: Shop | null, badgeKey: string): number {
  return shop?.badge_rewards?.[badgeKey] ?? 10
}
