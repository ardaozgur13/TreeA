import { Progress as P } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

export function Progress({ className, value = 0, ...props }: React.ComponentProps<typeof P.Root>) {
  const v = Math.max(0, Math.min(100, value ?? 0))
  return (
    <P.Root className={cn('relative h-3 w-full overflow-hidden rounded-full bg-surface-2', className)} value={v} {...props}>
      <P.Indicator className="h-full rounded-full bg-success transition-[width] duration-300" style={{ width: `${v}%` }} />
    </P.Root>
  )
}
