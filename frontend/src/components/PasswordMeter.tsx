// Üç bölmeli şifre gücü çubuğu: zayıfsa ilk bölme kırmızı, ortaysa ilk iki sarı, güçlüyse üçü de yeşil.
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'
import { passwordStrength } from '@/lib/password'

const fills = ['bg-error', 'bg-gold', 'bg-success'] as const

export function PasswordMeter({ password }: { password: string }) {
  if (!password) return null
  const level = passwordStrength(password)
  const label = tr.register.strength[level]
  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <div className="grid grid-cols-3 gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={2} aria-valuenow={level} aria-label={tr.register.strengthAria(label)}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={cn('h-2 rounded-full transition-colors', i <= level ? fills[level] : 'bg-surface-2')} />
        ))}
      </div>
      <span className={cn('text-sm font-bold', level === 0 ? 'text-error' : level === 1 ? 'text-text' : 'text-success')}>{label}</span>
    </div>
  )
}
