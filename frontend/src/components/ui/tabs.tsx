import { Tabs as T } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

export const Tabs = T.Root

export function TabsList({ className, ...props }: React.ComponentProps<typeof T.List>) {
  return <T.List className={cn('inline-flex gap-1 rounded-2xl bg-surface-2 p-1', className)} {...props} />
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof T.Trigger>) {
  return (
    <T.Trigger
      className={cn(
        'min-h-10 flex-1 rounded-xl px-4 text-sm font-bold text-muted data-[state=active]:bg-surface data-[state=active]:text-text',
        className,
      )}
      {...props}
    />
  )
}

export const TabsContent = T.Content
