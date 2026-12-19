// Üst çubuk: simge, ad, XP. Seri yok. Yetkili rolde Motor Odası düğmesi (bölüm 3.2, 3.4).
import { Star } from 'lucide-react'
import { tr } from '@/copy/tr'
import { Avatar } from './Avatar'
import { MotorButton } from './MotorRoom'

interface Props {
  avatar: string
  name: string
  xp: number
  canViewTrace: boolean
}

export function TopBar({ avatar, name, xp, canViewTrace }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4">
        <Avatar avatar={avatar} />
        <span className="min-w-0 flex-1 truncate text-base font-extrabold">{name}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-base font-extrabold" aria-label={tr.topbar.xpAria(xp)}>
          <Star className="size-5 fill-gold text-gold" aria-hidden />
          <span aria-hidden>{xp}</span>
        </span>
        {canViewTrace && <MotorButton />}
      </div>
    </header>
  )
}
