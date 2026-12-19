// Ana sayfanın sahnesi: yumuşak gökyüzü, birkaç bulut, en altta tepeler ve küçük ağaçlar.
// Düz SVG, hareket yok. Renkler tokens.css'teki sahne değişkenlerinden gelir; kış süsü açıksa tepelerde kar olur.
import { useTheme } from '@/theme'

function Cloud({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 120 44" className={className} style={style}>
      <path
        d="M14 38 C2 38 2 22 16 22 C16 10 34 6 42 16 C48 4 72 4 76 18 C90 12 104 20 100 30 C112 30 114 38 104 38 Z"
        fill="var(--cloud)"
        opacity={0.85}
      />
    </svg>
  )
}

function Tree({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-3} y={-4} width={6} height={18} rx={2} fill="var(--trunk)" />
      <circle cx={0} cy={-16} r={14} fill="var(--crown)" />
      <circle cx={-9} cy={-8} r={10} fill="var(--crown)" />
      <circle cx={10} cy={-7} r={10} fill="var(--crown-dark)" />
    </g>
  )
}

/** Sayfanın arka planı; içeriğin arkasında, tıklamayı engellemez. */
export function HomeBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, var(--sky-top) 0%, var(--sky-bottom) 70%)' }} />
      <Cloud className="absolute w-28" style={{ top: '7%', left: '-4%' }} />
      <Cloud className="absolute w-36" style={{ top: '24%', right: '-6%' }} />
      <Cloud className="absolute w-24" style={{ top: '48%', left: '-3%' }} />
      <Cloud className="absolute w-32" style={{ top: '66%', right: '-5%' }} />
    </div>
  )
}

/** Yolun altındaki tepeler; akışın içinde durur, yolun sonuna yerleşir. */
export function HomeHills() {
  const { winter } = useTheme()
  return (
    <svg aria-hidden viewBox="0 0 400 150" preserveAspectRatio="none" className="pointer-events-none relative block h-36 w-full">
      <path d="M0 70 C70 40 130 60 200 52 C270 44 330 30 400 50 V150 H0 Z" fill="var(--hill-far)" />
      <path d="M0 98 C80 70 150 92 220 82 C290 72 340 84 400 76 V150 H0 Z" fill="var(--hill-mid)" />
      <path d="M0 122 C90 106 170 120 250 112 C320 105 360 112 400 108 V150 H0 Z" fill="var(--hill-near)" />
      {winter && (
        <g fill="var(--snow)" opacity={0.9}>
          <path d="M0 70 C70 40 130 60 200 52 C270 44 330 30 400 50 V56 C330 38 270 52 200 60 C130 68 70 48 0 78 Z" />
        </g>
      )}
      <Tree x={36} y={96} s={1.1} />
      <Tree x={64} y={104} s={0.8} />
      <Tree x={340} y={88} s={1.2} />
      <Tree x={370} y={100} s={0.85} />
    </svg>
  )
}
