// 3B düğme: tek bileşen, 5 varyant (bölüm 4.2). 48 px, 16 px köşe, altta 4 px koyu kenar.
// Üzerine gelince hafif kalkar ve parlar (index.css), basınca 4 px iner.
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import * as React from 'react'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-btn font-bold text-base transition-[transform,translate,box-shadow,background-color,filter] duration-100 enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 [&_svg]:size-5 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-primary-strong text-[var(--on-strong)] shadow-[0_4px_0_var(--primary-dark)] enabled:active:translate-y-1 enabled:active:shadow-none',
        success:
          'bg-success-strong text-[var(--on-strong)] shadow-[0_4px_0_color-mix(in_srgb,var(--success-strong)_70%,black)] enabled:active:translate-y-1 enabled:active:shadow-none',
        danger:
          'bg-danger-strong text-[var(--on-strong)] shadow-[0_4px_0_color-mix(in_srgb,var(--danger-strong)_70%,black)] enabled:active:translate-y-1 enabled:active:shadow-none',
        secondary:
          'border-2 border-line bg-surface text-text shadow-[0_4px_0_var(--line)] enabled:active:translate-y-1 enabled:active:shadow-none',
        ghost: 'bg-transparent text-muted enabled:hover:bg-surface-2',
      },
      size: {
        default: 'h-12 px-5',
        icon: 'size-12 p-0',
        sm: 'h-10 px-4 text-sm',
      },
      block: { true: 'w-full', false: '' },
    },
    defaultVariants: { variant: 'primary', size: 'default', block: false },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot.Root : 'button'
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : (type ?? 'button')}
        className={cn(buttonVariants({ variant, size, block }), className)}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

export { buttonVariants }
