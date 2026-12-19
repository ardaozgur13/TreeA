import { Toaster as Sonner } from 'sonner'
import { useTheme } from '@/theme'

export { toast } from 'sonner'

export function Toaster() {
  const { resolved } = useTheme()
  return (
    <Sonner
      theme={resolved}
      position="top-center"
      toastOptions={{
        classNames: {
          toast: '!bg-surface !text-text !border-2 !border-line !rounded-2xl !font-sans !text-base',
          description: '!text-muted',
        },
      }}
    />
  )
}
