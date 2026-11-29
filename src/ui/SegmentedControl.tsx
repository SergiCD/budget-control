import { motion } from 'framer-motion'
import { useId } from 'react'

type Option<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/**
 * A glass pill with a sliding selection. Built on native radio inputs, so arrow
 * keys, the tab order and screen-reader announcements come from the browser.
 */
export function SegmentedControl<T extends string>({ label, options, value, onChange, className = '' }: Props<T>) {
  const name = useId()

  return (
    <fieldset className={`inline-flex gap-0.5 rounded-pill p-1 glass ${className}`}>
      <legend className="sr-only">{label}</legend>
      {options.map((o) => {
        const on = o.value === value
        return (
          <label
            key={o.value}
            className={`relative h-8 cursor-pointer rounded-pill px-3.5 text-[14px] leading-8 font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${on ? 'text-ink' : 'text-muted hover:text-ink'}`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={on}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {on && (
              <motion.span
                layoutId={`${name}-pill`}
                className="absolute inset-0 rounded-pill bg-surface shadow-[0_1px_3px_rgb(20_23_26/0.1)]"
                transition={{ type: 'spring', stiffness: 380, damping: 32 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </label>
        )
      })}
    </fieldset>
  )
}
