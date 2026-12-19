// Öztürk-Codex'in ekranları gelene kadar geçici boş sayfa.
import { EmptyCard } from '@/components/StateViews'
import { tr } from '@/copy/tr'

export function Placeholder({ title }: { title: string }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-extrabold">{title}</h1>
      <EmptyCard title={tr.states.comingSoon}>{tr.states.emptyHistory}</EmptyCard>
    </div>
  )
}
