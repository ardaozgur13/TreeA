// /magaza: rozetlerden gelen tokenla ön ad ve profil simgesi alınır. Bakiye sunucuda hesaplanır.
import { Check } from 'lucide-react'
import { useState } from 'react'
import { ApiError } from '@/api'
import { avatarIcon } from '@/components/Avatar'
import { TokenCoin } from '@/components/TokenCoin'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { tr } from '@/copy/tr'
import { useCourse } from '@/course'
import { shopAction, useShop, type ShopItem } from '@/lib/shop'
import { cn } from '@/lib/utils'

const t = tr.shop

export function Shop() {
  const shop = useShop()
  const { state, reload } = useCourse()
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const name = state?.display_name ?? ''

  if (!shop) {
    return <div className="mx-auto max-w-2xl p-4"><Card role="status" className="h-40 p-4 motion-safe:animate-pulse"><span className="sr-only">{tr.common.loading}</span></Card></div>
  }

  const label = (i: ShopItem) => (i.kind === 'title' ? i.name ?? i.key : tr.account.avatars[i.key] ?? i.key)

  async function act(i: ShopItem) {
    if (busy) return
    const id = `${i.kind}:${i.key}`
    setBusy(id)
    setNote(null)
    try {
      if (i.owned) {
        await shopAction('/api/shop/equip', { kind: i.kind, key: i.equipped && i.kind === 'title' ? null : i.key })
      } else {
        await shopAction('/api/shop/buy', { kind: i.kind, key: i.key })
        setNote({ ok: true, text: t.bought(label(i)) })
      }
      if (i.kind === 'avatar') void reload()
    } catch (e) {
      setNote({ ok: false, text: e instanceof ApiError ? e.detail : tr.common.errorUnknown })
    } finally {
      setBusy(null)
    }
  }

  function ItemButton({ i }: { i: ShopItem }) {
    const short = !i.owned && i.price > shop!.tokens
    return (
      <Button
        size="sm"
        variant={i.equipped ? 'success' : i.owned ? 'secondary' : 'primary'}
        disabled={busy !== null || short || (i.equipped && i.kind === 'avatar')}
        onClick={() => void act(i)}
        title={short ? t.notEnough(i.price - shop!.tokens) : undefined}
        aria-label={`${label(i)}: ${i.equipped ? (i.kind === 'title' ? t.remove : t.inUse) : i.owned ? t.use : t.buy(i.price)}`}
        className="w-full"
      >
        {i.equipped ? (i.kind === 'title' ? <><Check aria-hidden />{t.inUse}</> : <><Check aria-hidden />{t.inUse}</>) : i.owned ? t.use : <><TokenCoin size={18} />{i.price}</>}
      </Button>
    )
  }

  const titles = shop.items.filter((i) => i.kind === 'title')
  const avatars = shop.items.filter((i) => i.kind === 'avatar')

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">{t.title}</h1>
          <p className="mt-1 text-base text-muted">{t.subtitle}</p>
          <p className="mt-1 text-sm font-bold text-muted">{t.earnedFrom(shop.from_answers, shop.from_badges)}</p>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full border-2 border-line bg-surface px-4 py-2 text-lg font-extrabold">
          <TokenCoin size={26} />{tr.account.tokens(shop.tokens)}
        </p>
      </header>
      {note && (
        <p role={note.ok ? 'status' : 'alert'} className={cn('rounded-xl border-2 bg-surface p-3 text-sm font-bold', note.ok ? 'border-success' : 'border-error')}>
          {note.text}
        </p>
      )}

      <section aria-labelledby="titles-h" className="flex flex-col gap-3">
        <div>
          <h2 id="titles-h" className="text-xl font-extrabold">{t.titles}</h2>
          <p className="text-sm text-muted">{t.titlesHelp}</p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {titles.map((i) => (
            <li key={i.key}>
              <Card className={cn('flex h-full flex-col gap-3 p-4', i.equipped && 'border-success')}>
                <span className="text-lg font-extrabold text-primary">{i.name}</span>
                <span className="-mt-2 truncate text-sm text-muted">{t.preview(i.name ?? '', name)}</span>
                <div className="mt-auto"><ItemButton i={i} /></div>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="avatars-h" className="flex flex-col gap-3">
        <div>
          <h2 id="avatars-h" className="text-xl font-extrabold">{t.avatars}</h2>
          <p className="text-sm text-muted">{t.avatarsHelp}</p>
        </div>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {avatars.map((i) => {
            const Icon = avatarIcon(i.key)
            return (
              <li key={i.key}>
                <Card className={cn('flex h-full flex-col items-center gap-2 p-3 text-center', i.equipped && 'border-success')}>
                  <span className={cn('grid size-14 place-items-center rounded-full', i.owned ? 'bg-primary-strong text-[var(--on-strong)]' : 'bg-surface-2 text-muted')}>
                    <Icon aria-hidden size={28} strokeWidth={2.5} />
                  </span>
                  <span className="text-sm font-extrabold">{label(i)}</span>
                  {i.price === 0 && <span className="-mt-1 text-xs text-muted">{t.free}</span>}
                  <div className="mt-auto w-full"><ItemButton i={i} /></div>
                </Card>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
