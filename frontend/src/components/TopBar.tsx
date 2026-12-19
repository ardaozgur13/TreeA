// Üst çubuk: solda TreeWay, sağda token, Motor Odası (yetkili rolde) ve profile giden ad (bölüm 3.2, 3.4).
// XP gösterilmez; para birimi token'dır. Seri yok.
import { Link } from 'react-router-dom'
import { tr } from '@/copy/tr'
import { useShop } from '@/lib/shop'
import { Avatar } from './Avatar'
import { MotorButton } from './MotorRoom'
import { TokenCoin } from './TokenCoin'

interface Props {
  avatar: string
  name: string
  label?: string | null
  /** Değişince token bakiyesi yeniden okunur (yeni rozet gelmiş olabilir). */
  xp: number
  canViewTrace: boolean
}

export function TopBar({ avatar, name, label, xp, canViewTrace }: Props) {
  const shop = useShop(xp)
  const title = shop?.title
  return (
    <header className="sticky top-0 z-40 border-b-2 border-line bg-surface pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <Link to="/" className="mr-auto rounded-xl px-1 text-xl font-black tracking-tight text-primary sm:text-2xl">
          {tr.app.name}
        </Link>
        {shop && (
          <span className="group relative">
            <Link to="/magaza" className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1 text-base font-extrabold" aria-label={tr.topbar.tokenAria(shop.tokens)} aria-describedby="token-help">
              <TokenCoin size={24} />
              <span aria-hidden>{shop.tokens}</span>
            </Link>
            <span id="token-help" role="tooltip"
              className="pointer-events-none invisible absolute top-full right-0 z-50 mt-2 w-64 rounded-2xl border-2 border-line bg-surface p-3 text-sm font-bold text-text opacity-0 shadow-xl transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              <span className="mb-1 flex items-center gap-1.5 text-base font-extrabold"><TokenCoin size={18} />{tr.topbar.tokenTitle}</span>
              <span className="font-normal text-muted">{tr.topbar.tokenHelp}</span>
            </span>
          </span>
        )}
        {canViewTrace && <MotorButton />}
        <Link
          to="/profil"
          aria-label={tr.topbar.profileAria(title ? `${title} ${name}` : name)}
          className="flex min-w-0 items-center gap-2 rounded-2xl py-1 pr-1 pl-1 hover:bg-surface-2 sm:pr-3"
        >
          <Avatar avatar={shop?.avatar ?? avatar} filled />
          <span className="hidden min-w-0 flex-col leading-tight sm:flex">
            <span className="max-w-40 truncate text-base font-extrabold">
              {title && <span className="text-primary">{title} </span>}
              {name}
            </span>
            {label && <span className="truncate text-xs font-bold text-muted">{label}</span>}
          </span>
        </Link>
      </div>
    </header>
  )
}
