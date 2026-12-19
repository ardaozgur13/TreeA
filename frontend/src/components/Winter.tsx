// Yılbaşı süsleri (bölüm 4.4): giriş ekranındaki süslü çam. Kar efekti kaldırıldı.
import { useTheme } from '@/theme'

/** Giriş ekranındaki süslü çam. */
export function DecoratedPine({ size = 160 }: { size?: number }) {
  const { winter } = useTheme()
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 100 100">
      <rect x={45} y={80} width={10} height={14} rx={2} fill="var(--trunk)" />
      <path d="M50 10 L80 50 H64 L84 80 H16 L36 50 H20 Z" fill="var(--success)" stroke="var(--success-strong)" strokeWidth={2} strokeLinejoin="round" />
      {winter && (
        <g>
          <circle cx={40} cy={48} r={3.5} fill="var(--primary)" />
          <circle cx={60} cy={56} r={3.5} fill="var(--gold)" />
          <circle cx={34} cy={72} r={3.5} fill="var(--gold)" />
          <circle cx={66} cy={74} r={3.5} fill="var(--primary)" />
          <circle cx={50} cy={66} r={3} fill="var(--snow)" />
          <path d="M50 2 l3 7 7 .5 -5.5 4.5 2 7 -6.5 -4 -6.5 4 2 -7 -5.5 -4.5 7 -.5 z" fill="var(--gold)" />
        </g>
      )}
    </svg>
  )
}
