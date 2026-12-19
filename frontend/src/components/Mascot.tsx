// Fidan: yuvarlak, yeşil, iki yapraklı, büyük gözlü küçük fidan (bölüm 4.6). Düz inline SVG.
// Hiçbir pozda üzgün ya da kızgın değildir. Ağaç sayfasında kullanılmaz.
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

function Eyes({ pose }: { pose: MascotPose }) {
  if (pose === 'happy' || pose === 'growing') {
    // Kapalı, gülen gözler
    return (
      <g stroke={FACE} strokeWidth={4} strokeLinecap="round" fill="none">
        <path d="M40 70 q7 -8 14 0" />
        <path d="M66 70 q7 -8 14 0" />
      </g>
    )
  }
  const look = pose === 'thinking' ? { dx: 3, dy: -4 } : { dx: 0, dy: 0 }
  return (
    <g>
      <circle cx={47} cy={70} r={10} fill="var(--mascot-eye)" stroke={FACE} strokeWidth={2.5} />
      <circle cx={73} cy={70} r={10} fill="var(--mascot-eye)" stroke={FACE} strokeWidth={2.5} />
      <circle cx={47 + look.dx} cy={71 + look.dy} r={5} fill={FACE} />
      <circle cx={73 + look.dx} cy={71 + look.dy} r={5} fill={FACE} />
      <circle cx={49 + look.dx} cy={68 + look.dy} r={1.8} fill="var(--mascot-eye)" />
      <circle cx={75 + look.dx} cy={68 + look.dy} r={1.8} fill="var(--mascot-eye)" />
      {pose === 'encourage' && (
        <g stroke={FACE} strokeWidth={3} strokeLinecap="round">
          <path d="M39 56 q8 -5 15 -1" fill="none" />
          <path d="M66 55 q7 -4 15 1" fill="none" />
        </g>
      )}
    </g>
  )
}

function Mouth({ pose }: { pose: MascotPose }) {
  switch (pose) {
    case 'happy':
      return <path d="M46 84 q14 16 28 0 z" fill={FACE} stroke={FACE} strokeWidth={2} strokeLinejoin="round" />
    case 'thinking':
      return <circle cx={64} cy={88} r={3.5} fill={FACE} />
    case 'encourage':
      return <path d="M48 85 q12 10 24 0" fill="none" stroke={FACE} strokeWidth={4} strokeLinecap="round" />
    case 'growing':
      return <path d="M52 86 q8 6 16 0" fill="none" stroke={FACE} strokeWidth={4} strokeLinecap="round" />
    default:
      return <path d="M50 85 q10 8 20 0" fill="none" stroke={FACE} strokeWidth={4} strokeLinecap="round" />
  }
}

function Leaves({ pose }: { pose: MascotPose }) {
  // encourage: sağ yaprak el sallar gibi yukarıda; thinking: yapraklar hafif yana yatık
  const left = pose === 'thinking' ? -50 : -35
  const right = pose === 'encourage' ? 70 : pose === 'thinking' ? 20 : 35
  return (
    <g stroke={LINE} strokeWidth={3.5} strokeLinejoin="round">
      <path d="M60 36 L60 22" fill="none" strokeLinecap="round" />
      <ellipse cx={48} cy={20} rx={13} ry={7} fill="var(--mascot-leaf)" transform={`rotate(${left} 58 22)`} />
      <ellipse cx={72} cy={20} rx={13} ry={7} fill="var(--mascot-leaf)" transform={`rotate(${right} 62 22)`} />
      {pose === 'growing' && <ellipse cx={60} cy={8} rx={6} ry={9} fill="var(--mascot-leaf)" />}
    </g>
  )
}

export function Mascot({ pose = 'idle', size = 96, scarf = false, className }: Props) {
  return (
    <svg
      role="img"
      aria-label={tr.mascot.aria}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={cn('shrink-0', className)}
      data-pose={pose}
    >
      <Leaves pose={pose} />
      <circle cx={60} cy={74} r={38} fill="var(--mascot-body)" stroke={LINE} strokeWidth={4} />
      {(pose === 'happy' || pose === 'encourage') && (
        <g fill="var(--mascot-cheek)" opacity={0.8}>
          <ellipse cx={36} cy={82} rx={6} ry={4} />
          <ellipse cx={84} cy={82} rx={6} ry={4} />
        </g>
      )}
      <Eyes pose={pose} />
      <Mouth pose={pose} />
      {pose === 'thinking' && (
        <g fill={LINE}>
          <circle cx={100} cy={40} r={3} />
          <circle cx={108} cy={30} r={4} />
        </g>
      )}
      {pose === 'growing' && (
        <g stroke="var(--gold)" strokeWidth={3} strokeLinecap="round">
          <path d="M18 34 l0 10 M13 39 l10 0" />
          <path d="M100 56 l0 8 M96 60 l8 0" />
        </g>
      )}
      {scarf && (
        <g stroke={LINE} strokeWidth={3} strokeLinejoin="round">
          <path d="M28 96 q32 16 64 0 l-2 9 q-30 14 -60 0 z" fill="var(--mascot-scarf)" />
          <path d="M80 102 l6 16 l-10 -2 z" fill="var(--mascot-scarf)" />
        </g>
      )}
    </svg>
  )
}
