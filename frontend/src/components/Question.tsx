// Soru parçaları: kod bloğu ve şıklar (docs/gorseller/3-giris-soru-sonuc.png).
// Kod ve şık metni düz metin basılır, ham HTML yok (UI-9): renklendirme yalnız metni <span>'lere böler.
import { Check } from 'lucide-react'
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'
import type { Option } from '@/types'

const KEYWORDS = new Set([
  'def', 'return', 'for', 'in', 'if', 'elif', 'else', 'while', 'import', 'from', 'as', 'class', 'lambda',
  'and', 'or', 'not', 'is', 'None', 'True', 'False', 'break', 'continue', 'pass', 'try', 'except', 'with',
  'print', 'len', 'range', 'list', 'dict', 'set', 'tuple', 'int', 'str', 'float', 'sum', 'min', 'max',
  'sorted', 'enumerate', 'zip',
])

type Kind = 'kw' | 'num' | 'str' | 'com' | 'txt'
const TOKEN = /(#[^\n]*)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([^A-Za-z0-9_#'"]+|.)/g

/** Python kodunu basit parçalara ayırır; parçaların birleşimi her zaman kodun kendisidir. */
export function tokenize(code: string): { kind: Kind; text: string }[] {
  const out: { kind: Kind; text: string }[] = []
  for (const m of code.matchAll(TOKEN)) {
    const [text, com, str, num, word] = m
    const kind: Kind = com ? 'com' : str ? 'str' : num ? 'num' : word && KEYWORDS.has(word) ? 'kw' : 'txt'
    const prev = out[out.length - 1]
    if (prev && prev.kind === 'txt' && kind === 'txt') prev.text += text
    else out.push({ kind, text })
  }
  return out
}

const COLOR: Record<Kind, string | undefined> = {
  kw: 'var(--code-kw)',
  num: 'var(--code-num)',
  str: 'var(--code-str)',
  com: 'color-mix(in srgb, var(--code-text) 55%, transparent)',
  txt: undefined,
}

export function CodeBlock({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-2xl bg-code-bg p-5 ring-1 ring-line font-mono text-base leading-[1.75] text-code-text" data-testid="code">
      <code>
        {tokenize(code).map((t, i) =>
          t.kind === 'txt' ? (
            t.text
          ) : (
            <span key={i} style={{ color: COLOR[t.kind] }}>
              {t.text}
            </span>
          ),
        )}
      </code>
    </pre>
  )
}

export type OptionMark = 'none' | 'correct' | 'wrong'

interface OptionListProps {
  options: Option[]
  selected: string | null
  onSelect: (id: string) => void
  disabled?: boolean
  /** Cevaptan sonra: doğru şık ve öğrencinin seçimi */
  correctOption?: string | null
  chosen?: string | null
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
            aria-keyshortcuts={String(i + 1)}
            disabled={disabled}
            onClick={() => onSelect(o.id)}
            data-mark={mark}
            className={cn(
              'flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 bg-surface px-5 py-3 text-left transition-colors disabled:cursor-default',
              mark === 'correct' && 'border-success shadow-[0_4px_0_var(--success)]',
              mark === 'wrong' && 'border-error shadow-[0_4px_0_var(--error)]',
              mark === 'none' &&
                (isSel
                  ? 'border-primary bg-surface-2 shadow-[0_4px_0_var(--primary)]'
                  : 'border-line shadow-[0_4px_0_var(--line)] enabled:hover:bg-surface-2'),
            )}
          >
            <span className="min-w-0 flex-1 font-mono text-lg font-semibold whitespace-pre-wrap break-words text-text">{o.text}</span>
            {mark === 'correct' && (
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-success-strong text-[var(--on-strong)]">
                <Check className="size-5" strokeWidth={3} aria-hidden />
                <span className="sr-only">{tr.level.correctMark}</span>
              </span>
            )}
            {mark === 'wrong' && <span className="sr-only">{tr.level.chosenMark}</span>}
          </button>
        )
      })}
    </div>
  )
}
