// <Leaves level={0|1|2|3} />: yaprak ve durum yazısı. Puan yerine öğrenciye giden tek gösterge.
// Yazı status alanından değil yaprak sayısından seçilir (bölüm 6.1).
import { Leaf } from 'lucide-react'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'
import type { LeafLevel } from '@/types'

interface Props {
  level: LeafLevel
  showLabel?: boolean
  size?: 'sm' | 'md'
  className?: string
}

export function leafLabel(level: LeafLevel): string {
  return tr.leaves.status[level]
}

export function Leaves({ level, showLabel = true, size = 'md', className }: Props) {
  const px = size === 'sm' ? 'size-4' : 'size-5'
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <span role="img" aria-label={tr.leaves.aria(level)} className="inline-flex items-center gap-0.5">
        {[1, 2, 3].map((i) => (
          <Leaf
            key={i}
            aria-hidden
            className={cn(px, i <= level ? 'fill-success text-success' : 'fill-transparent text-line')}
            strokeWidth={2.25}
          />
        ))}
      </span>
      {showLabel && <span className="text-sm text-muted">{leafLabel(level)}</span>}
    </span>
  )
}
