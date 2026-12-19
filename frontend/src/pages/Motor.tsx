// /motor: Motor Odası tam sayfası. Yetkisi olmayan / sayfasına döner (UI-7).
import { Navigate } from 'react-router-dom'
import { TraceList } from '@/components/MotorRoom'
import { tr } from '@/copy/tr'
import { useCourse } from '@/course'

export function Motor() {
  const { canViewTrace } = useCourse()
  if (!canViewTrace) return <Navigate to="/" replace />
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-2xl font-extrabold">{tr.motor.title}</h1>
      <p className="mb-5 text-base text-muted">{tr.motor.subtitle}</p>
      <TraceList />
    </div>
  )
}
