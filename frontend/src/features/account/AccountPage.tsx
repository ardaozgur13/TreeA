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

export function Counter({ value, label, center }: { value: number | string; label: string; center?: boolean }) {
  return (
    <Card className={"p-5" + (center ? " px-2 text-center" : "")}>
      <strong className="block text-3xl leading-tight font-extrabold tabular-nums">{value}</strong>
      <p className="mt-1 text-base text-muted">{label}</p>
    </Card>
  )
}

/** Yatay ilerleme çubuğu (tasarım: yeşil dolgu, açık zemin). */
export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}
      className="mt-3 h-3.5 overflow-hidden rounded-full bg-surface-2">
      <div className="h-full rounded-full bg-success" style={{ width: `${pct}%` }} />
    </div>
  )
}
