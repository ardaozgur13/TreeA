// Rozet kazanınca verilen token miktarı. Sunucu sözleşmesinde ödül alanı yok; bakiye kazanılan rozetlerden hesaplanır.
import type { Badge } from '@/types'

const REWARDS: Record<string, number> = {
  ilk_filiz: 5,
  ilk_yaprak: 5,
  merakli: 5,
  dort_adim: 10,
  yeniden_filiz: 10,
  kasif: 10,
  kok_saldim: 15,
  yeni_ufuk: 15,
  dal_verdim: 20,
  kis_agaci: 20,
  on_yaprak: 25,
  ulu_cinar: 50,
}

export function badgeReward(key: string): number {
  return REWARDS[key] ?? 10
}

export function tokenBalance(badges: Badge[]): number {
  return badges.filter((b) => b.earned).reduce((sum, b) => sum + badgeReward(b.key), 0)
}
