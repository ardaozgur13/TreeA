// Level sonu (docs/gorseller/3-giris-soru-sonuc.png): kazanılan token, doğru sayısı, kavram yaprakları, yeni rozet.
// Puan yok, azalan yaprak gösterilmez (UI-4).
import { TreePine } from 'lucide-react'
import { motion } from 'motion/react'
import { tr } from '@/copy/tr'
import { levelTokens, useShop } from '@/lib/shop'
import { TokenCoin } from './TokenCoin'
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

function statusText(c: ConceptChange): string {
  if (c.leaf_after === 3 || c.status === 'review') return tr.summary.solid
  return c.status === 'learning' ? tr.summary.learning : ''
}

/** "Level 3: Sözlükler" → "Harika! Level 3 tamamlandı" */
export function doneHeading(title: string): string {
  const m = title.match(/^level\s*\d+/i)
  return tr.summary.done(m ? m[0] : title)
}

function ChangeRow({ c }: { c: ConceptChange }) {
  const kind = changeKind(c)
  if (kind === 'steady') {
    // Aynı kaldı ya da azaldı: aynı yazı, yaprak sayısı gösterilmez.
    return (
      <Card className="flex flex-col gap-1 p-5">
        <span className="text-lg leading-tight font-extrabold">{c.concept_name}</span>
        <span className="text-base text-muted">{tr.summary.steady}</span>
      </Card>
    )
  }
  return (
    <Card className="flex items-center justify-between gap-3 p-5">
      <span className="min-w-0">
        <span className="block text-lg leading-tight font-extrabold">{kind === 'grew' ? tr.summary.grew(c.concept_name) : c.concept_name}</span>
        <span className="mt-1 block text-base text-muted">{statusText(c)}</span>
      </span>
      {kind === 'grew' ? (
        <span className="flex shrink-0 items-center gap-1.5 text-muted">
          <Leaves level={c.leaf_before} showLabel={false} size="sm" />
          <span aria-hidden>→</span>
          <Leaves level={c.leaf_after} showLabel={false} size="sm" />
        </span>
      ) : (
        <Leaves level={3} showLabel={false} size="sm" />
      )}
    </Card>
  )
}

interface Props {
  summary: LevelSummary
  badges: Badge[]
  onDone: () => void
}

export function LevelSummaryView({ summary, badges, onDone }: Props) {
  const { winter } = useTheme()
  const shop = useShop()
  return (
    <div className="flex flex-1 flex-col gap-4 pb-4" data-testid="level-summary">
      <div className="flex flex-col items-center gap-3 text-center">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.35 }}>
          <Mascot pose="happy" size={128} scarf={winter} />
        </motion.div>
        <h1 className="text-3xl leading-tight font-extrabold">{doneHeading(summary.title)}</h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="flex flex-col gap-1 p-5">
          <span className="text-base text-muted">{tr.summary.tokenLabel}</span>
          <span className="flex items-center gap-2 text-3xl font-extrabold"><TokenCoin size={30} />{tr.summary.tokens(levelTokens(shop, summary.correct, summary.total, badges.map((b) => b.key)))}</span>
        </Card>
        <Card className="flex flex-col gap-1 p-5">
          <span className="text-base text-muted">{tr.summary.correctLabel}</span>
          <span className="text-3xl font-extrabold">{tr.summary.correct(summary.correct, summary.total)}</span>
        </Card>
      </div>

      {summary.concept_changes.map((c) => (
        <ChangeRow key={c.concept_name} c={c} />
      ))}

      {badges.length > 0 && (
        <Card className="flex items-center gap-4 p-5">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-strong text-[var(--on-strong)] shadow-[0_4px_0_var(--primary-dark)]">
            <TreePine className="size-7" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-lg font-extrabold">{tr.summary.newBadges(badges.length)}</span>
            <span className="block text-base text-muted">{badges.map((b) => b.name).join(' ve ')}</span>
          </span>
        </Card>
      )}

      <p className="text-center text-base text-muted">{summary.next_hint || tr.summary.next}</p>
      <Button block onClick={onDone} autoFocus className="mt-auto">
        {tr.summary.backToTree}
      </Button>
    </div>
  )
}
