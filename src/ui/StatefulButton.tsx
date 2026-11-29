import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useRef, useState } from 'react'

export type ActionState = 'idle' | 'busy' | 'done'

type Props = {
  labels: { idle: string; busy: string; done: string }
  /** Runs the action. Resolves when it is done; throws to go back to idle. */
  onRun: () => Promise<void>
  variant?: 'primary' | 'secondary'
  state?: ActionState
  onStateChange?: (s: ActionState) => void
}

// Local writes finish in milliseconds; a beat of "busy" makes the change legible.
const MIN_BUSY_MS = 650

/**
 * A full-width pill that shows its own progress: idle → "Cancelando…" with a
 * spinner → a check and the result. Its width never changes, so the layout
 * below it does not jump.
 */
export function StatefulButton({ labels, onRun, variant = 'primary', state: controlled, onStateChange }: Props) {
  const [own, setOwn] = useState<ActionState>('idle')
  const state = controlled ?? own
  const set = (s: ActionState) => {
    setOwn(s)
    onStateChange?.(s)
  }
  const running = useRef(false)

  const run = async () => {
    if (running.current || state !== 'idle') return
    running.current = true
    set('busy')
    try {
      await Promise.all([onRun(), new Promise((r) => setTimeout(r, MIN_BUSY_MS))])
      set('done')
    } catch {
      set('idle')
    } finally {
      running.current = false
    }
  }

  const tone = variant === 'primary' ? 'bg-ink text-white' : 'bg-surface text-ink shadow-[var(--shadow-glass)]'

  return (
    <button
      type="button"
      onClick={run}
      aria-disabled={state !== 'idle'}
      // The visible text swaps inside an animation; the label states it plainly.
      aria-label={labels[state]}
      aria-live="polite"
      className={`relative flex h-[50px] w-full items-center justify-center overflow-hidden rounded-pill text-body font-medium transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-[.97] aria-disabled:hover:translate-y-0 aria-disabled:active:scale-100 ${tone}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={state}
          className="flex items-center gap-2"
          initial={{ y: 14, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -14, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        >
          {state === 'busy' && (
            <span
              aria-hidden="true"
              className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80"
            />
          )}
          {state === 'done' && <Check aria-hidden="true" className="size-[18px]" strokeWidth={2.4} />}
          {labels[state]}
        </motion.span>
      </AnimatePresence>
    </button>
  )
}
