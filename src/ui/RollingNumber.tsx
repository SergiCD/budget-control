import { motion, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { useEffect } from 'react'

type Props = {
  /**
   * The integer whose digits are shown, in the same unit as `format`'s output:
   * cents for "1443,65 €", whole euros for "450 €". Each digit column counts
   * this value, so a mismatch shows the wrong digits.
   */
  value: number
  format: (value: number) => string
  className?: string
}

const STAGGER_MS = 45 // each column to the left starts a beat later, so a carry ripples up
const CELL = 1.1 // em; a touch taller than the digits so nothing clips

/**
 * A number whose digits roll like an odometer when it changes.
 *
 * Technique from Bencho's Rolling counter (MIT): a column does not animate to its
 * digit but to the count of whole units it represents (for 1443,65 the cents
 * column counts 144365, the tens-of-cents 14436…). Shown modulo ten on a 0–9–0
 * strip, that means 9 → 10 rolls forward one step instead of spinning back
 * through every digit to reach zero.
 */
export function RollingNumber({ value, format, className }: Props) {
  const text = format(value)
  const chars = [...text]
  // Number the digits from the right: the last digit is place 0, the one before it 1…
  const digitsAfter = chars.map((_, i) => chars.slice(i + 1).filter((c) => /\d/.test(c)).length)

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((ch, i) =>
          /\d/.test(ch) ? (
            <Column
              key={`d${digitsAfter[i]}`}
              count={Math.floor(value / 10 ** digitsAfter[i]!)}
              place={digitsAfter[i]!}
            />
          ) : (
            // Keyed from the right so separators keep their identity when the number grows.
            <span key={`s${chars.length - i}`}>{ch}</span>
          ),
        )}
      </span>
    </span>
  )
}

function Column({ count, place }: { count: number; place: number }) {
  const still = useReducedMotion()
  const spring = useSpring(count, { stiffness: 220, damping: 26, mass: 1 })
  const y = useTransform(spring, (v) => `${-(((v % 10) + 10) % 10) * CELL}em`)

  useEffect(() => {
    if (still) return spring.jump(count)
    // A big jump would whip the low columns through hundreds of turns; one turn reads as change.
    const delta = count - spring.get()
    if (Math.abs(delta) > 10) spring.jump(count - Math.sign(delta) * 10)
    const t = setTimeout(() => spring.set(count), place * STAGGER_MS)
    return () => clearTimeout(t)
  }, [count, place, spring, still])

  return (
    <span
      aria-hidden="true"
      className="inline-block overflow-hidden align-top"
      style={{ height: `${CELL}em`, lineHeight: `${CELL}em` }}
    >
      <motion.span className="block" style={{ y }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => (
          <span key={i} className="block" style={{ height: `${CELL}em` }}>
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  )
}
