// Üst çubuk: simge, ad, XP. Seri yok. Yetkili rolde Motor Odası düğmesi (bölüm 3.2, 3.4).
import { Star } from 'lucide-react'
import { tr } from '@/copy/tr'
import { Avatar } from './Avatar'
import { MotorButton } from './MotorRoom'

interface Props {
  avatar: string
  name: string
  label?: string | null
  xp: number
  canViewTrace: boolean
}

export function TopBar({ avatar, name, label, xp, canViewTrace }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Avatar avatar={avatar} />
        <span className="flex min-w-0 flex-1 items-baseline gap-2">
          <span className="truncate text-base font-extrabold">{name}</span>
          {label && <span className="shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-sm font-bold text-muted">{label}</span>}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-base font-extrabold" aria-label={tr.topbar.xpAria(xp)}>
          <Star className="size-5 fill-gold text-gold" aria-hidden />
          <span aria-hidden>{xp}</span>
        </span>
        {canViewTrace && <MotorButton />}
      </div>
    </header>
  )
}
