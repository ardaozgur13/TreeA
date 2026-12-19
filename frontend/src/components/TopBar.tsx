// Üst çubuk: solda TreeWay, sağda XP, token, Motor Odası (yetkili rolde) ve profile giden ad (bölüm 3.2, 3.4). Seri yok.
import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@/api'
import { tr } from '@/copy/tr'
import { tokenBalance } from '@/lib/tokens'
import type { ProfileResponse } from '@/types'
import { Avatar } from './Avatar'
import { MotorButton } from './MotorRoom'
import { TokenCoin } from './TokenCoin'

interface Props {
  avatar: string
  name: string
  label?: string | null
  xp: number
  canViewTrace: boolean
}

/** Token bakiyesi kazanılan rozetlerden gelir; XP değişince yeniden okunur. */
function useTokens(xp: number): number | null {
  const [tokens, setTokens] = useState<number | null>(null)
  useEffect(() => {
    let active = true
    api<ProfileResponse>('/api/me/profile').then(
      (p) => active && setTokens(tokenBalance(p.badges)),
      () => undefined,
    )
    return () => {
      active = false
    }
  }, [xp])
  return tokens
}

export function TopBar({ avatar, name, label, xp, canViewTrace }: Props) {
  const tokens = useTokens(xp)
  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-surface pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <Link to="/" className="mr-auto rounded-xl px-1 text-xl font-black tracking-tight text-primary sm:text-2xl">
          {tr.app.name}
        </Link>
        <span className="inline-flex items-center gap-1 text-base font-extrabold" aria-label={tr.topbar.xpAria(xp)}>
          <Star className="size-5 fill-gold text-gold" aria-hidden />
          <span aria-hidden>{xp}<span className="hidden sm:inline"> XP</span></span>
        </span>
        {tokens !== null && (
          <Link to="/rozetler" className="inline-flex items-center gap-1 rounded-xl px-1 text-base font-extrabold" aria-label={tr.topbar.tokenAria(tokens)}>
            <TokenCoin size={22} />
            <span aria-hidden>{tokens}</span>
          </Link>
        )}
        {canViewTrace && <MotorButton />}
        <Link
          to="/profil"
          aria-label={tr.topbar.profileAria(name)}
          className="flex min-w-0 items-center gap-2 rounded-2xl py-1 pr-1 pl-1 sm:pr-3 hover:bg-surface-2"
        >
          <Avatar avatar={avatar} filled />
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="max-w-32 truncate text-base font-extrabold">{name}</span>
            {label && <span className="truncate text-xs font-bold text-muted">{label}</span>}
          </span>
        </Link>
      </div>
    </header>
  )
}
