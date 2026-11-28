import { motion } from 'framer-motion'
import { useId, useRef, type KeyboardEvent } from 'react'

type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/**
 * A glass pill with a sliding selection. Behaves as a radio group: arrow keys
 * move the choice, and only the selected option is in the tab order.
 */
export function SegmentedControl<T extends string>({ label, options, value, onChange, className = '' }: Props<T>) {
  const pill = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const onKey = (e: KeyboardEvent, i: number) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = (i + step + options.length) % options.length
    onChange(options[next]!.value)
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} className={`glass inline-flex gap-0.5 rounded-pill p-1 ${className}`}>
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`relative h-8 rounded-pill px-3.5 text-[14px] font-medium transition-colors ${on ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            {on && (
              <motion.span
                layoutId={pill}
                className="absolute inset-0 rounded-pill bg-surface shadow-[0_1px_3px_rgb(20_23_26/0.1)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
