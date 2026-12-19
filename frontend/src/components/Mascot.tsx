// Fidan (bölüm 4.6, docs/gorseller/5-fidan.png): yumurta biçimli yeşil gövde, açık karın, iki sivri yaprak,
// büyük gözler, yanaklar ve küçük kollar. Düz inline SVG. Hiçbir pozda üzgün ya da kızgın değildir.
// Ağaç sayfasında kullanılmaz.
import { tr } from '@/copy/tr'
import { cn } from '@/lib/utils'

export type MascotPose = 'idle' | 'thinking' | 'happy' | 'encourage' | 'growing'

interface Props {
  pose?: MascotPose
  size?: number
  scarf?: boolean
  className?: string
}

const LINE = 'var(--mascot-line)'
const FACE = 'var(--mascot-face)'
const SW = 4.5

/** Gövde merkezi ve yarıçapları */
const CX = 60
const CY = 80
const RX = 35
const RY = 39

function Leaf({ d, small }: { d: string; small?: boolean }) {
  return <path d={d} fill="var(--mascot-leaf)" stroke={LINE} strokeWidth={small ? 3.5 : SW} strokeLinejoin="round" />
}

function Sprout({ pose }: { pose: MascotPose }) {
  if (pose === 'growing') {
    // Küçülmüş, yeni filizlenen yapraklar
    return (
      <g>
        <path d="M60 42 V30" stroke={LINE} strokeWidth={3.5} strokeLinecap="round" />
        <Leaf small d="M59 31 C52 24 44 24 41 28 C46 34 53 34 59 31 Z" />
        <Leaf small d="M61 31 C68 24 76 24 79 28 C74 34 67 34 61 31 Z" />
      </g>
    )
  }
  return (
    <g>
      <path d="M60 42 V24" stroke={LINE} strokeWidth={SW} strokeLinecap="round" />
      <Leaf d="M58 24 C48 12 32 10 25 15 C32 27 46 30 58 24 Z" />
      <Leaf d="M62 24 C72 11 88 9 95 13 C89 26 75 30 62 24 Z" />
    </g>
  )
}

/** Kollar: idle/thinking aşağıda, encourage sağ kol yukarıda, happy iki kol yukarıda, growing yok. */
function Arms({ pose }: { pose: MascotPose }) {
  if (pose === 'growing') return null
  const down = { l: 'M27 90 C18 94 16 104 20 108', r: 'M93 90 C102 94 104 104 100 108' }
  const up = { l: 'M27 78 C17 72 15 62 19 56', r: 'M93 78 C103 72 105 62 101 56' }
  const l = pose === 'happy' ? up.l : down.l
  const r = pose === 'happy' || pose === 'encourage' ? up.r : down.r
  return (
    <g fill="none" stroke={LINE} strokeLinecap="round">
      <path d={l} strokeWidth={9} />
      <path d={r} strokeWidth={9} />
      <path d={l} strokeWidth={4} stroke="var(--mascot-body)" />
      <path d={r} strokeWidth={4} stroke="var(--mascot-body)" />
    </g>
  )
}

function Eyes({ pose }: { pose: MascotPose }) {
  if (pose === 'happy') {
    return (
      <g stroke={FACE} strokeWidth={4} strokeLinecap="round" fill="none">
        <path d="M39 76 q8 -9 16 0" />
        <path d="M65 76 q8 -9 16 0" />
      </g>
    )
  }
  if (pose === 'growing') {
    // Kapalı, huzurlu gözler
    return (
      <g stroke={FACE} strokeWidth={4} strokeLinecap="round" fill="none">
        <path d="M39 74 q8 7 16 0" />
        <path d="M65 74 q8 7 16 0" />
      </g>
    )
  }
  const look = pose === 'thinking' ? { dx: 2, dy: -3 } : { dx: 0, dy: 0 }
  return (
    <g>
      {[46, 74].map((x) => (
        <g key={x}>
          <circle cx={x} cy={74} r={11} fill="var(--mascot-eye)" stroke={FACE} strokeWidth={3.5} />
          <circle cx={x + look.dx} cy={75 + look.dy} r={5.5} fill={FACE} />
          <circle cx={x + 2 + look.dx} cy={72 + look.dy} r={2} fill="var(--mascot-eye)" />
        </g>
      ))}
    </g>
  )
}

function Mouth({ pose }: { pose: MascotPose }) {
  switch (pose) {
    case 'happy':
      return <path d="M50 90 q10 13 20 0 z" fill="var(--mascot-mouth)" stroke={FACE} strokeWidth={2.5} strokeLinejoin="round" />
    case 'thinking':
      return <path d="M55 94 h10" stroke={FACE} strokeWidth={4} strokeLinecap="round" />
    case 'growing':
      return <circle cx={60} cy={93} r={3} fill={FACE} />
    default:
      return <path d="M51 91 q9 8 18 0" fill="none" stroke={FACE} strokeWidth={4} strokeLinecap="round" />
  }
}

export function Mascot({ pose = 'idle', size = 96, scarf = false, className }: Props) {
  return (
    <svg
      role="img"
      aria-label={tr.mascot.aria}
      width={size}
      height={size}
      viewBox="0 0 120 130"
      className={cn('shrink-0 overflow-visible', className)}
      data-pose={pose}
    >
      {pose === 'happy' && (
        <g stroke="var(--mascot-spark)" strokeWidth={3.5} strokeLinecap="round">
          <path d="M30 36 l-5 -6" />
          <path d="M90 36 l5 -6" />
        </g>
      )}
      {pose === 'growing' && (
        <g stroke="var(--mascot-spark)" strokeWidth={3.5} strokeLinecap="round">
          <path d="M24 34 v12 M18 40 h12" />
          <path d="M96 28 v12 M90 34 h12" />
        </g>
      )}
      {pose === 'thinking' && (
        <g fill={LINE}>
          <circle cx={100} cy={36} r={4} />
          <circle cx={110} cy={24} r={5.5} />
        </g>
      )}
      <Sprout pose={pose} />
      <Arms pose={pose} />
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="var(--mascot-body)" stroke={LINE} strokeWidth={SW} />
      <ellipse cx={CX} cy={CY + 21} rx={21} ry={13} fill="var(--mascot-belly)" />
      <g fill="var(--mascot-cheek)" opacity={0.9}>
        <ellipse cx={34} cy={86} rx={5} ry={4} />
        <ellipse cx={86} cy={86} rx={5} ry={4} />
      </g>
      <Eyes pose={pose} />
      <Mouth pose={pose} />
      {scarf && (
        <g stroke={LINE} strokeWidth={3} strokeLinejoin="round">
          <path d="M29 104 q31 12 62 0 l-1 9 q-30 11 -60 0 z" fill="var(--mascot-scarf)" />
          <path d="M80 109 l3 16 l9 -2 l-3 -16 z" fill="var(--mascot-scarf)" />
        </g>
      )}
    </svg>
  )
}
