import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Kendi renk adlarımızı tanıt; yoksa `border-success` kenar kalınlığı sanılır ve `border-2` silinir.
const COLORS = [
  'bg', 'surface', 'surface-2', 'text', 'muted', 'line', 'primary', 'primary-strong', 'primary-dark',
  'success', 'success-strong', 'error', 'danger-strong', 'gold', 'trunk', 'pine', 'code-bg', 'code-text', 'hero-text', 'hero-muted', 'node-idle',
]
const twMerge = extendTailwindMerge({
  extend: {
    theme: { color: COLORS },
    classGroups: { 'font-size': [{ text: ['base', 'sm', 'lg', 'xl', '2xl'] }] },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Cevap için tekrar denemede de aynı kalan kimlik. */
export function newRequestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

/** ISO tarihi Türkçe kısa biçime çevirir. */
export function shortDate(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
}

/** Sunucu başlığı "Level 3: Sözlükler" ya da yalnız "Sözlükler" gönderebilir; ikisi de aynı görünür. */
export function levelTitle(seq: number, title: string): string {
  return /^level\s*\d+/i.test(title.trim()) ? title.trim() : `Level ${seq}: ${title.trim()}`
}
