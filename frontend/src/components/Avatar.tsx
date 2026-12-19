// Profil simgesi: catalog.AVATARS anahtarlarından biri. Fotoğraf yok, emoji yok.
import { Bird, Footprints, PawPrint, Sprout, Squirrel, TreePine, type LucideIcon } from 'lucide-react'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'

export const AVATAR_KEYS = ['sapling', 'owl', 'fox', 'deer', 'squirrel', 'pinecone'] as const

const ICONS: Record<string, LucideIcon> = {
  sapling: Sprout,
  owl: Bird,
  fox: PawPrint,
  deer: Footprints,
  squirrel: Squirrel,
  pinecone: TreePine,
}

export function Avatar({ avatar, className }: { avatar: string; className?: string }) {
  const Icon = ICONS[avatar] ?? Sprout
  return (
    <span
      role="img"
      aria-label={tr.account.avatars[avatar] ?? tr.account.avatars.sapling}
      className={cn('inline-flex size-10 items-center justify-center rounded-full border-2 border-line bg-surface-2 text-primary', className)}
    >
      <Icon className="size-5" aria-hidden />
    </span>
  )
}
