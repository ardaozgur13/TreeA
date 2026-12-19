// Her sayfada gereken durumlar: yükleniyor (iskelet), hata (Yeniden dene), boş.
import { AlertCircle } from 'lucide-react'
import type { ReactNode } from 'react'
import { tr } from '@/copy/tr'
import { Button } from './ui/button'
import { Card, Skeleton } from './ui/card'

export function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label={tr.common.loading} className="flex flex-col gap-4">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  )
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card role="alert" className="flex flex-col items-center gap-3 p-6 text-center">
      <AlertCircle className="size-8 text-primary" aria-hidden />
      <p className="text-lg font-extrabold">{tr.common.errorTitle}</p>
      <p className="text-base text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {tr.common.retry}
        </Button>
      )}
    </Card>
  )
}

export function EmptyCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center gap-2 p-6 text-center">
      <p className="text-lg font-extrabold">{title}</p>
      {children && <div className="text-base text-muted">{children}</div>}
    </Card>
  )
}
