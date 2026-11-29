import type { Chip } from './views'

type Props = {
  chips: Chip[]
  active: string | undefined
  onToggle: (id: string) => void
}

/**
 * Filters under the cluster, as in the reference: a few colour dots of the
 * members, a label and a count. Choosing one fades the bubbles that don't match.
 */
export function FilterChips({ chips, active, onToggle }: Props) {
  if (chips.length === 0) return <div className="h-[52px]" aria-hidden="true" />
  return (
    <fieldset className="flex flex-wrap justify-center gap-2">
      <legend className="sr-only">Filtros</legend>
      {chips.map((c) => {
        const on = c.id === active
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(c.id)}
            className={`flex h-[52px] flex-col items-start justify-center gap-1 rounded-control px-3 text-left transition-[background-color,transform] duration-200 ease-spring active:scale-[.97] ${on ? 'glass' : 'hover:bg-white/40'}`}
          >
            <span className="flex" aria-hidden="true">
              {c.colors.map((color, i) => (
                <span
                  key={i}
                  className="-mr-1 size-3.5 rounded-full ring-2 ring-ground"
                  style={{ background: color }}
                />
              ))}
              {c.count > c.colors.length && (
                <span className="ml-2 text-label leading-3.5 font-medium text-muted">+{c.count - c.colors.length}</span>
              )}
            </span>
            <span className="text-label leading-none font-medium text-ink">
              {c.label} <span className="text-muted">{c.count}</span>
            </span>
          </button>
        )
      })}
    </fieldset>
  )
}
