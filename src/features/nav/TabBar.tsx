import { Link, useRouterState } from '@tanstack/react-router'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from 'framer-motion'
import { CalendarDays, List, Wallet, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'

const TABS: { to: '/' | '/calendario' | '/movimientos'; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Inicio', icon: Wallet },
  { to: '/calendario', label: 'Calendario', icon: CalendarDays },
  { to: '/movimientos', label: 'Movimientos', icon: List },
]

/** One tab is 44 px wide and tabs sit 2 px apart, so each step moves the bubble 46 px. */
const STEP = 46

/** Floating glass navigation at the bottom of the main screens. */
export function TabBar() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  const index = TABS.findIndex((t) => t.to === path)
  if (index === -1) return null

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(16px,env(safe-area-inset-bottom))]"
    >
      <ul className="relative flex gap-0.5 rounded-pill p-1 glass">
        <TabBubble index={index} />
        {TABS.map(({ to, label, icon: Icon }) => {
          const on = path === to
          return (
            <li key={to}>
              <Link
                to={to}
                aria-label={label}
                aria-current={on ? 'page' : undefined}
                className={`relative grid size-11 place-items-center rounded-full transition-colors duration-300 ${on ? 'text-ink' : 'text-muted hover:text-ink'}`}
              >
                <Icon aria-hidden="true" className="relative size-5" strokeWidth={2} />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * The bubble behind the current tab. It travels on a soft spring and its shape
 * follows its speed: the faster it goes, the more it stretches sideways and
 * flattens. A second, bouncier spring smooths that shape, so when the bubble
 * stops it wobbles back into a circle instead of snapping. The shine fades while
 * it moves and returns once it settles.
 */
function TabBubble({ index }: { index: number }) {
  const reduce = useReducedMotion()
  const target = useMotionValue(index * STEP)
  useEffect(() => {
    target.set(index * STEP)
  }, [index, target])

  const x = useSpring(target, reduce ? { duration: 0 } : { stiffness: 320, damping: 24, mass: 0.9 })
  const speed = useVelocity(x)
  const stretch = useTransform(speed, [-1000, 0, 1000], reduce ? [1, 1, 1] : [1.45, 1, 1.45])
  const squash = useTransform(speed, [-1000, 0, 1000], reduce ? [1, 1, 1] : [0.74, 1, 0.74])
  const jelly = { stiffness: 600, damping: 9, mass: 0.6 }
  const scaleX = useSpring(stretch, jelly)
  const scaleY = useSpring(squash, jelly)
  const shine = useTransform(speed, [-900, 0, 900], [0.15, 1, 0.15])

  return (
    <motion.span
      aria-hidden="true"
      style={{ x, scaleX, scaleY }}
      className="pointer-events-none absolute top-1 left-1 size-11 rounded-full bg-surface shadow-[0_1px_3px_rgb(20_23_26/0.1),inset_0_-2px_4px_rgb(20_23_26/0.04)]"
    >
      <motion.span
        style={{ opacity: shine }}
        className="absolute inset-x-2 top-1 h-3 rounded-full bg-gradient-to-b from-white to-white/0"
      />
    </motion.span>
  )
}
