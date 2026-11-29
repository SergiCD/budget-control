import { Link, useRouterState } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { CalendarDays, List, Wallet, type LucideIcon } from 'lucide-react'

const TABS: { to: '/' | '/calendario' | '/movimientos'; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Inicio', icon: Wallet },
  { to: '/calendario', label: 'Calendario', icon: CalendarDays },
  { to: '/movimientos', label: 'Movimientos', icon: List },
]

/** Floating glass navigation at the bottom of the main screens. */
export function TabBar() {
  const path = useRouterState({ select: (s) => s.location.pathname })
  if (!TABS.some((t) => t.to === path)) return null

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[max(16px,env(safe-area-inset-bottom))]"
    >
      <ul className="flex gap-0.5 rounded-pill p-1 glass">
        {TABS.map(({ to, label, icon: Icon }) => {
          const on = path === to
          return (
            <li key={to}>
              <Link
                to={to}
                aria-label={label}
                aria-current={on ? 'page' : undefined}
                className={`relative grid size-11 place-items-center rounded-full transition-colors ${on ? 'text-ink' : 'text-muted hover:text-ink'}`}
              >
                {on && (
                  <motion.span
                    layoutId="tab-pill"
                    className="absolute inset-0 rounded-full bg-surface shadow-[0_1px_3px_rgb(20_23_26/0.1)]"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon aria-hidden="true" className="relative size-5" strokeWidth={2} />
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
