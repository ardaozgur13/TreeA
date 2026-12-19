// Level sonu: XP, doğru sayısı, kavram yaprakları, yeni rozet. Puan yok, azalan yaprak gösterilmez (UI-4).
import { Award, Star } from 'lucide-react'
import { motion } from 'motion/react'
import { tr } from '@/copy/tr'
import { useTheme } from '@/theme'
import type { Badge, ConceptChange, LevelSummary } from '@/types'
import { Leaves } from './Leaves'
import { Mascot } from './Mascot'
import { Button } from './ui/button'
import { Card } from './ui/card'

/** Yazı yaprak sayısından seçilir: arttı, 3'tü 3 kaldı, ya da aynı kaldı/azaldı (bölüm 5). */
export function changeKind(c: ConceptChange): 'grew' | 'solid' | 'steady' {
  if (c.leaf_after > c.leaf_before) return 'grew'
  if (c.leaf_before === 3 && c.leaf_after === 3) return 'solid'
  return 'steady'
}

function ChangeRow({ c }: { c: ConceptChange }) {
  const kind = changeKind(c)
  if (kind === 'grew') {
    return (
      <li className="flex flex-col gap-1 rounded-2xl border-2 border-line bg-surface p-4">
        <span className="text-base font-bold">{tr.summary.grew(c.concept_name)}</span>
        <span className="flex items-center gap-2 text-sm text-muted">
          <Leaves level={c.leaf_before} showLabel={false} size="sm" />
          <span aria-hidden>→</span>
          <Leaves level={c.leaf_after} showLabel={false} size="sm" />
        </span>
      </li>
    )
  }
  if (kind === 'solid') {
    return (
      <li className="flex items-center justify-between gap-2 rounded-2xl border-2 border-line bg-surface p-4">
        <span>
          <span className="block text-base font-bold">{c.concept_name}</span>
          <span className="block text-sm text-muted">{tr.summary.solid}</span>
        </span>
        <Leaves level={3} showLabel={false} size="sm" />
      </li>
    )
  }
  // Aynı kaldı ya da azaldı: aynı yazı, yaprak sayısı gösterilmez.
  return (
    <li className="flex flex-col gap-1 rounded-2xl border-2 border-line bg-surface p-4">
      <span className="text-base font-bold">{c.concept_name}</span>
      <span className="text-sm text-muted">{tr.summary.steady}</span>
    </li>
  )
}

interface Props {
  summary: LevelSummary
  badges: Badge[]
  onDone: () => void
}

export function LevelSummaryView({ summary, badges, onDone }: Props) {
  const { winter } = useTheme()
  return (
    <div className="flex flex-col gap-5" data-testid="level-summary">
      <div className="flex flex-col items-center gap-3 text-center">
        <Mascot pose="happy" size={104} scarf={winter} />
        <h1 className="text-2xl font-extrabold">{tr.summary.title}</h1>
        <p className="text-base text-muted">{summary.title}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4 }}>
          <Card className="flex flex-col items-center gap-1 p-4">
            <Star className="size-7 fill-gold text-gold" aria-hidden />
            <span className="text-xl font-extrabold">{tr.summary.xp(summary.xp_earned)}</span>
          </Card>
        </motion.div>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, delay: 0.1 }}>
          <Card className="flex flex-col items-center gap-1 p-4">
            <span className="text-xl font-extrabold">{tr.summary.correct(summary.correct, summary.total)}</span>
            <span className="text-sm text-muted">{tr.summary.correctLabel}</span>
          </Card>
        </motion.div>
      </div>

      {summary.concept_changes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {summary.concept_changes.map((c) => (
            <ChangeRow key={c.concept_name} c={c} />
          ))}
        </ul>
      )}

      {badges.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-extrabold">{tr.summary.newBadge}</h2>
          {badges.map((b) => (
            <Card key={b.key} className="flex items-center gap-3 p-4">
              <span className="inline-flex size-12 items-center justify-center rounded-full bg-surface-2">
                <Award className="size-6 text-gold" aria-hidden />
              </span>
              <span>
                <span className="block text-base font-extrabold">{b.name}</span>
                <span className="block text-sm text-muted">{b.condition}</span>
              </span>
            </Card>
          ))}
        </section>
      )}

      <p className="text-center text-sm text-muted">{summary.next_hint || tr.summary.next}</p>
      <Button block onClick={onDone} autoFocus>
        {tr.summary.backToTree}
      </Button>
    </div>
  )
}
