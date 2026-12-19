// Yılbaşı süsleri (bölüm 4.4): en çok 20 sabit kar tanesi ve sayfanın altında kar. Hareket yok.
import { useTheme } from '@/theme'

// Sabit konumlar: her açılışta aynı, rastgelelik yok.
const FLAKES = [
  [6, 8, 3], [18, 22, 2], [31, 6, 2.5], [44, 15, 2], [57, 4, 3], [69, 19, 2], [82, 9, 2.5], [93, 24, 2],
  [12, 38, 2], [27, 46, 2.5], [88, 42, 2], [74, 33, 2], [4, 58, 2.5], [96, 62, 2],
]

export function Snowflakes() {
  const { winter } = useTheme()
  if (!winter) return null
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 100 100">
      {FLAKES.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r / 4} fill="var(--snow)" stroke="var(--snow-edge)" strokeWidth={0.15} />
      ))}
    </svg>
  )
}

export function SnowGround() {
  const { winter } = useTheme()
  if (!winter) return null
  return (
    <svg aria-hidden className="pointer-events-none block h-10 w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
      <path d="M0 6 Q12 2 25 5 T50 4 T75 5 T100 3 V10 H0 Z" fill="var(--snow)" stroke="var(--snow-edge)" strokeWidth={0.3} />
    </svg>
  )
}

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
