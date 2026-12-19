import { Dialog as D } from 'radix-ui'
import { X } from 'lucide-react'
import * as React from 'react'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'

export const Sheet = D.Root
export const SheetTrigger = D.Trigger
export const SheetClose = D.Close

const sides = {
  right: 'inset-y-0 right-0 h-full w-full max-w-md border-l-2',
  bottom: 'inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-t-3xl border-t-2',
  left: 'inset-y-0 left-0 h-full w-full max-w-xs border-r-2',
} as const

export function SheetContent({
  side = 'right',
  className,
  children,
  ...props
}: React.ComponentProps<typeof D.Content> & { side?: keyof typeof sides }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-[color-mix(in_srgb,var(--text)_35%,transparent)]" />
      <D.Content
        className={cn('fixed z-50 flex flex-col overflow-hidden border-line bg-surface text-text shadow-2xl', sides[side], className)}
        {...props}
      >
        {children}
        <D.Close
          className="absolute right-3 top-3 inline-flex size-10 items-center justify-center rounded-xl text-muted hover:bg-surface-2"
          aria-label={tr.common.close}
        >
          <X className="size-5" />
        </D.Close>
      </D.Content>
    </D.Portal>
  )
}

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof D.Title>) {
  return <D.Title className={cn('text-lg font-extrabold', className)} {...props} />
}

export function SheetDescription({ className, ...props }: React.ComponentProps<typeof D.Description>) {
  return <D.Description className={cn('text-sm text-muted', className)} {...props} />
}
