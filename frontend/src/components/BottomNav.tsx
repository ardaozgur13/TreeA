// Alt menü: Öğren, İlerleme, Rozetler, Profil. 1024 px ve üstünde soldaki menü olur (bölüm 3.2).
import { Award, BarChart3, Sprout, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'

const items = [
  { to: '/', label: tr.nav.learn, icon: Sprout, end: true },
  { to: '/ilerleme', label: tr.nav.progress, icon: BarChart3, end: false },
  { to: '/rozetler', label: tr.nav.badges, icon: Award, end: false },
  { to: '/profil', label: tr.nav.profile, icon: UserRound, end: false },
]

export function BottomNav() {
  return (
    <nav
      aria-label={tr.nav.menu}
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t-2 border-line bg-surface pb-[env(safe-area-inset-bottom)]',
        'lg:sticky lg:top-16 lg:z-20 lg:inset-auto lg:h-[calc(100dvh-4rem)] lg:w-56 lg:shrink-0 lg:border-r-2 lg:border-t-0 lg:bg-transparent lg:pb-0',
      )}
    >
      <ul className="mx-auto flex max-w-md justify-around lg:mx-0 lg:max-w-none lg:flex-col lg:gap-1 lg:p-3">
        {items.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="flex-1 lg:flex-none">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-sm font-bold lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-4 lg:text-base',
                  isActive ? 'text-primary lg:bg-surface-2' : 'text-muted hover:bg-surface-2/60 hover:text-text',
                )
              }
            >
              <Icon className="size-6" aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
