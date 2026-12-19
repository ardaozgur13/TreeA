import { Star } from "lucide-react"
import { Leaves } from "@/components/Leaves"
import { Card } from "@/components/ui/card"
import { tr } from "@/copy/tr"
import { AccountPage, Counter } from "./AccountPage"

const t = tr.account

export function ProgressPage() {
  return <AccountPage>{({ stats: s, concepts }) => <>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-extrabold">{t.progress}</h1>
      <p className="text-sm text-muted">{t.streak(s.streak_days)}</p>
    </header>
    <Card className="space-y-2 p-4 font-bold">
      <p className="flex justify-between gap-2">
        {t.seen}<span>{t.ratio(s.concepts_seen, s.concepts_total)}</span>
      </p>
      <p className="flex items-center gap-2">
        <Star aria-hidden size={20} className="fill-current text-gold" />
        {t.xp}<span className="ml-auto">{s.xp}</span>
      </p>
    </Card>
    <div className="grid grid-cols-2 gap-3">
      <Counter label={t.completed} value={s.levels_done} />
      <Counter label={t.answered} value={s.answered} />
      <Counter label={t.correct} value={t.ratio(s.correct, s.answered)} />
      <Counter label={t.duration} value={t.time(s.seconds)} />
    </div>
    <Card className="p-4">
      <h2 className="mb-2 text-lg font-bold">{t.leaves}</h2>
      {concepts.length ? <ul>
        {concepts.map(c => (
          <li key={c.key} className="flex items-center justify-between gap-2 py-2 text-sm">
            <span className="min-w-0 font-bold">{c.name}</span>
            <span className="shrink-0"><Leaves level={c.leaf_level} /></span>
          </li>
        ))}
      </ul> : <p className="text-muted">{t.empty}</p>}
    </Card>
  </>}</AccountPage>
}
