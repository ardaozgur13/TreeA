import { useEffect, useState, type ReactNode } from "react"
import { api } from "@/api"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { tr } from "@/copy/tr"
import type { ProfileResponse } from "@/types"

function useProfile() {
  const [profile, setProfile] = useState<ProfileResponse>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    api<ProfileResponse>("/api/me/profile").then(
      data => { if (active) setProfile(data) },
      () => { if (active) setFailed(true) },
    )
    return () => { active = false }
  }, [attempt])
  return { profile, setProfile, failed, retry: () => {
    setFailed(false)
    setAttempt(n => n + 1)
  } }
}

type Content = (data: ProfileResponse, update: (data: ProfileResponse) => void) => ReactNode

export function AccountPage({ children }: { children: Content }) {
  const { profile, setProfile, failed, retry } = useProfile()
  return (
    <div className="mx-auto w-full min-w-0 max-w-xl space-y-4 p-4 text-text [overflow-wrap:anywhere]">
      {failed ? (
        <Card className="space-y-3 p-4">
          <p role="alert">{tr.account.loadError}</p>
          <Button onClick={retry}>{tr.common.retry}</Button>
        </Card>
      ) : profile ? children(profile, setProfile) : (
        <Card role="status" className="space-y-4 p-4 motion-safe:animate-pulse">
          <span className="sr-only">{tr.common.loading}</span>
          <div className="h-6 w-1/2 rounded-full bg-surface-2" />
          <div className="h-24 rounded-xl bg-surface-2" />
        </Card>
      )}
    </div>
  )
}

export function Counter({ value, label }: { value: number | string; label: string }) {
  return (
    <Card className="p-4">
      <strong className="text-2xl font-extrabold tabular-nums">{value}</strong>
      <p className="text-sm text-muted">{label}</p>
    </Card>
  )
}
