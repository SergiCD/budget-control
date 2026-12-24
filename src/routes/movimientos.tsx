import { Link, createFileRoute } from '@tanstack/react-router'
import { AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { formatEUR, monthOf, parseISODate, type Expense } from '@/domain'
import { ExpenseSheet } from '@/features/add/ExpenseSheet'
import { useMonthData } from '@/hooks/useMonthData'
import { CATEGORY_COLORS } from '@/ui/categories'

const searchSchema = z.object({ categoria: z.string().optional().catch(undefined) })

export const Route = createFileRoute('/movimientos')({
  validateSearch: (search) => searchSchema.parse(search),
  component: Transactions,
})

const dayLabel = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

/** This month's expenses by day; tapping one opens it to edit or delete. Search and older months arrive in phase 7. */
function Transactions() {
  const { categoria } = Route.useSearch()
  const { expenses, categories, today, month, ready } = useMonthData()
  const [editing, setEditing] = useState<Expense | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  // The row that opened the sheet may be gone (deleted, or moved to another day),
  // so focus goes to the title first; the sheet then returns it to the row if it is still there.
  const closeSheet = useCallback(() => {
    heading.current?.focus()
    setEditing(null)
  }, [])
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const only = categoria ? byId.get(categoria) : undefined
  const days = useMemo(() => {
    const groups = new Map<string, typeof expenses>()
    const shown = expenses.filter((e) => monthOf(e.date) === month && (!categoria || e.categoryId === categoria))
    for (const e of shown.toSorted((a, b) => b.date.localeCompare(a.date))) {
      groups.set(e.date, [...(groups.get(e.date) ?? []), e])
    }
    return [...groups]
  }, [expenses, month, categoria])

  return (
    <main className="mx-auto max-w-[480px] px-[22px] pt-[max(24px,env(safe-area-inset-top))] pb-32">
      <h1 ref={heading} tabIndex={-1} className="text-title font-medium tracking-[-0.03em] outline-none">
        Movimientos
      </h1>
      {only && (
        <Link
          to="/movimientos"
          aria-label={`Quitar el filtro ${only.name}`}
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-pill pr-2.5 pl-3.5 text-[14px] font-medium glass"
        >
          {only.name}
          <X aria-hidden="true" className="size-4 text-muted" />
        </Link>
      )}
      {ready && days.length === 0 && <p className="mt-4 text-body text-ink-2">Aún no hay gastos este mes.</p>}
      {days.map(([date, list]) => {
        const { y, m, d } = parseISODate(date)
        return (
          <section key={date} className="mt-6">
            <h2 className="flex justify-between text-label font-medium text-muted">
              <span className="first-letter:uppercase">{dayLabel.format(new Date(y, m - 1, d))}</span>
              <span className="tabular">{formatEUR(list.reduce((s, e) => s + e.amountCents, 0))}</span>
            </h2>
            <ul className="mt-2 divide-y divide-hair rounded-card bg-surface/70 px-4">
              {list.map((e) => {
                const c = byId.get(e.categoryId)
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => setEditing(e)}
                      className="-mx-4 flex w-[calc(100%+2rem)] items-center gap-3 rounded-card px-4 py-3 text-left transition-colors hover:bg-surface active:bg-surface"
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ background: c ? CATEGORY_COLORS[c.hue] : undefined }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body">{e.merchant ?? c?.name}</span>
                        <span className="block text-label text-muted">{c?.name}</span>
                      </span>
                      <span className="text-body font-medium tabular">{formatEUR(e.amountCents)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      <AnimatePresence>
        {editing && <ExpenseSheet categories={categories} today={today} expense={editing} onClose={closeSheet} />}
      </AnimatePresence>
    </main>
  )
}
