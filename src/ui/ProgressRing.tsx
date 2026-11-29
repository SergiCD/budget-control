import { motion, useReducedMotion } from 'framer-motion'

type Props = {
  /** Radius of the thing the ring goes around, px. */
  radius: number
  /** 0..1 fills the arc; above 1 the ring is full and turns to the accent all round. */
  value: number
  /** Text at the end of the arc, e.g. "333 €". */
  label: string
}

const GAP = 16 // between the bubble's edge and the ring
const STROKE = 5
const SEGMENTS = 36 // the track is a dashed ring, as in the reference
const TRACK = STROKE + 4 // the white glass band under the arc
const LABEL_GAP = 14 // from the band's outer edge to the label; diagonals bring a corner ~4 px closer

/**
 * The ring around a focused bubble: a segmented glass track with a red arc that
 * draws in from twelve o'clock, and the figure it stands for at its end.
 */
export function ProgressRing({ radius, value, label }: Props) {
  const still = useReducedMotion()
  const r = radius + GAP
  const size = (r + STROKE) * 2 + 4
  const c = size / 2
  const circumference = 2 * Math.PI * r
  const shown = Math.max(0, Math.min(1, value))
  // Where the arc ends, for the label: clockwise from the top. The anchor sits
  // just outside the ring, and the label is shifted away from the centre by half
  // its own size along the same direction, so its nearest edge — not its middle —
  // touches the anchor. That keeps it clear of the ring at any angle.
  const angle = -Math.PI / 2 + shown * 2 * Math.PI
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const lx = c + cos * (r + TRACK / 2 + LABEL_GAP)
  const ly = c + sin * (r + TRACK / 2 + LABEL_GAP)
  const shift = `translate(${-50 + cos * 50}%, ${-50 + sin * 50}%)`

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="rgb(255 255 255 / 0.75)"
          strokeWidth={TRACK}
          style={{ filter: 'drop-shadow(0 1px 2px rgb(20 23 26 / 0.12))' }}
        />
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="rgb(20 23 26 / 0.14)"
          strokeWidth={STROKE - 1}
          strokeDasharray={`${circumference / SEGMENTS - 4} 4`}
        />
        <motion.circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          transform={`rotate(-90 ${c} ${c})`}
          initial={{ pathLength: still ? shown : 0 }}
          animate={{ pathLength: shown }}
          transition={{ type: 'spring', stiffness: 90, damping: 20, delay: still ? 0 : 0.25 }}
        />
      </svg>
      <motion.span
        className="absolute text-[18px] font-medium tabular whitespace-nowrap text-ink"
        style={{ left: lx, top: ly, transform: shift }}
        initial={{ opacity: still ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: still ? 0 : 0.6 }}
      >
        {label}
      </motion.span>
    </div>
  )
}
