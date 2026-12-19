// Profil simgesi: üçü herkese açık, on ikisi mağazadan alınır. Fotoğraf yok, emoji yok.
import { Bird, Bot, Cat, Crown, Dog, Flame, Gem, Ghost, Leaf, Rabbit, Rocket, Snowflake, Sprout, Star, TreePine, type LucideIcon } from 'lucide-react'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'

export const AVATAR_KEYS = ['sprout', 'tree-pine', 'star', 'snowflake', 'leaf', 'bird'] as const

const ICONS: Record<string, LucideIcon> = {
  sprout: Sprout,
  'tree-pine': TreePine,
  star: Star,
  snowflake: Snowflake,
  leaf: Leaf,
  bird: Bird,
  cat: Cat,
  dog: Dog,
  rabbit: Rabbit,
  ghost: Ghost,
  rocket: Rocket,
  bot: Bot,
  flame: Flame,
  gem: Gem,
  crown: Crown,
}

export function avatarIcon(key: string): LucideIcon {
  return ICONS[key] ?? Sprout
}

export function Avatar({ avatar, className, filled }: { avatar: string; className?: string; filled?: boolean }) {
  const Icon = avatarIcon(avatar)
  return (
    <span
      role="img"
      aria-label={tr.account.avatars[avatar] ?? tr.account.avatars.sprout}
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
        filled ? 'bg-primary-strong text-[var(--on-strong)]' : 'border-2 border-line bg-surface-2 text-primary',
        className,
      )}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  )
}
