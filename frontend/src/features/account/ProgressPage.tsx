import { Leaves, leafLabel } from "@/components/Leaves"
import { Card } from "@/components/ui/card"
import { tr } from "@/copy/tr"
import { AccountPage, Bar, Counter } from "./AccountPage"

const t = tr.account

export function ProgressPage() {
  return <AccountPage>{({ stats: s, concepts }) => <>
    <header className="flex flex-wrap items-baseline justify-between gap-2">
      <h1 className="text-3xl font-extrabold">{t.progress}</h1>
      <p className="text-base text-muted">{t.streak(s.streak_days)}</p>
    </header>
    <Card className="p-5">
      <p className="flex justify-between gap-2 text-lg font-extrabold">
        {t.seen}<span className="tabular-nums">{t.ratio(s.concepts_seen, s.concepts_total)}</span>
      </p>
      <Bar value={s.concepts_seen} max={s.concepts_total} label={t.seen} />
    </Card>
    <div className="grid grid-cols-2 gap-3">
      <Counter label={t.completed} value={s.levels_done} />
      <Counter label={t.answered} value={s.answered} />
      <Counter label={t.correct} value={t.ratio(s.correct, s.answered)} />
      <Counter label={t.duration} value={t.time(s.seconds)} />
    </div>
    <Card className="p-5">
      <h2 className="mb-2 text-xl font-extrabold">{t.leaves}</h2>
      {concepts.length ? <ul>
        {concepts.map(c => (
          <li key={c.key} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-2.5">
            <span className="min-w-0 text-base font-extrabold">{c.name}</span>
            <Leaves level={c.leaf_level} showLabel={false} />
            <span className="text-right text-base text-muted">{leafLabel(c.leaf_level)}</span>
          </li>
        ))}
      </ul> : <p className="text-muted">{t.empty}</p>}
    </Card>
  </>}</AccountPage>
}
