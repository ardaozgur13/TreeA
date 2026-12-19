import { Switch as S } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

export function Switch({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn(
        'relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 border-line bg-surface-2 transition-colors data-[state=checked]:border-primary-strong data-[state=checked]:bg-primary-strong',
        className,
      )}
      {...props}
    >
      <S.Thumb className="block size-6 translate-x-0.5 rounded-full bg-surface shadow transition-transform data-[state=checked]:translate-x-[1.6rem]" />
    </S.Root>
  )
}
