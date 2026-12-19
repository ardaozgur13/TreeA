// Profil simgesi: catalog.AVATARS anahtarlarından biri. Fotoğraf yok, emoji yok.
import { Bird, Leaf, Snowflake, Sprout, Star, TreePine, type LucideIcon } from 'lucide-react'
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
}

export function Avatar({ avatar, className }: { avatar: string; className?: string }) {
  const Icon = ICONS[avatar] ?? Sprout
  return (
    <span
      role="img"
      aria-label={tr.account.avatars[avatar] ?? tr.account.avatars.sprout}
      className={cn('inline-flex size-10 items-center justify-center rounded-full border-2 border-line bg-surface-2 text-primary', className)}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  )
}
