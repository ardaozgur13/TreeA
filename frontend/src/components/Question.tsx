// Soru parçaları: kod bloğu ve şıklar. Kod ve şık metni düz metin basılır, ham HTML yok (UI-9).
import { Check, X } from 'lucide-react'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'
import type { Option, OptionId } from '@/types'

export function CodeBlock({ code }: { code: string }) {
  return (
    <pre
      className="overflow-x-auto rounded-2xl border-2 border-line bg-surface-2 p-4 font-mono text-base leading-relaxed text-text"
      data-testid="code"
    >
      <code>{code}</code>
    </pre>
  )
}

export type OptionMark = 'none' | 'correct' | 'wrong'

interface OptionListProps {
  options: Option[]
  selected: OptionId | null
  onSelect: (id: OptionId) => void
  disabled?: boolean
  /** Cevaptan sonra: doğru şık ve öğrencinin seçimi */
  correctOption?: OptionId | null
  chosen?: OptionId | null
}

export function OptionList({ options, selected, onSelect, disabled, correctOption, chosen }: OptionListProps) {
  const revealed = correctOption != null
  return (
    <div role="radiogroup" aria-label={tr.level.question} className="flex flex-col gap-3">
      {options.map((o, i) => {
        const isSel = selected === o.id
        const mark: OptionMark = revealed ? (o.id === correctOption ? 'correct' : o.id === chosen ? 'wrong' : 'none') : 'none'
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={isSel}
            aria-label={tr.level.optionAria(String(i + 1), o.text)}
            disabled={disabled}
            onClick={() => onSelect(o.id)}
            data-mark={mark}
            className={cn(
              'flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 bg-surface px-4 py-3 text-left transition-colors disabled:cursor-default',
              mark === 'correct' && 'border-success',
              mark === 'wrong' && 'border-error',
              mark === 'none' && (isSel ? 'border-primary bg-surface-2' : 'border-line enabled:hover:bg-surface-2'),
            )}
          >
            <kbd
              aria-hidden
              className={cn(
                'inline-flex size-8 shrink-0 items-center justify-center rounded-lg border-2 font-sans text-sm font-extrabold',
                isSel && !revealed ? 'border-primary text-primary' : 'border-line text-muted',
              )}
            >
              {i + 1}
            </kbd>
            <span className="min-w-0 flex-1 whitespace-pre-wrap break-words font-mono text-base text-text">{o.text}</span>
            {mark === 'correct' && (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-text">
                <Check className="size-5 text-success" aria-hidden />
                <span className="sr-only">{tr.level.correctMark}</span>
              </span>
            )}
            {mark === 'wrong' && (
              <span className="inline-flex items-center gap-1 text-sm font-bold text-text">
                <X className="size-5 text-error" aria-hidden />
                <span className="sr-only">{tr.level.chosenMark}</span>
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
