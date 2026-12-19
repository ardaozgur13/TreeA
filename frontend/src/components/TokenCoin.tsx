// Token parası: altın para, ortasında çam ve üstünde T harfi. Rozet ödülleri bununla gösterilir.
export function TokenCoin({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 32 32" className={className}>
      <circle cx={16} cy={16} r={15} fill="var(--gold)" />
      <circle cx={16} cy={16} r={12} fill="none" stroke="color-mix(in srgb, var(--gold) 55%, black)" strokeWidth={1.5} />
      <path d="M16 9 L22 18 H19 L23 23 H9 L13 18 H10 Z" fill="color-mix(in srgb, var(--success-strong) 85%, black)" />
      <rect x={15} y={23} width={2} height={3} rx={0.5} fill="color-mix(in srgb, var(--gold) 45%, black)" />
      <text x={16} y={19.5} textAnchor="middle" fontSize={7.5} fontWeight={900} fill="var(--gold)" fontFamily="system-ui, sans-serif">T</text>
    </svg>
  )
}
