import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'
import { formatEUR, monthOf, parseISODate } from '@/domain'
import { useMonthData } from '@/features/home/useMonthData'
import { CATEGORY_COLORS } from '@/ui/categories'

export const Route = createFileRoute('/movimientos')({
  component: Transactions,
})

const dayLabel = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

/** This month's expenses by day. Search, editing and older months arrive in phase 7. */
function Transactions() {
  const { expenses, categories, month, ready } = useMonthData()
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const days = useMemo(() => {
    const groups = new Map<string, typeof expenses>()
    for (const e of [...expenses].filter((e) => monthOf(e.date) === month).sort((a, b) => b.date.localeCompare(a.date))) {
      groups.set(e.date, [...(groups.get(e.date) ?? []), e])
    }
    return [...groups]
  }, [expenses, month])

  return (
    <main className="mx-auto max-w-[480px] px-[22px] pb-32 pt-[max(24px,env(safe-area-inset-top))]">
      <h1 className="text-title font-medium tracking-[-0.03em]">Movimientos</h1>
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
                  <li key={e.id} className="flex items-center gap-3 py-3">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: c ? CATEGORY_COLORS[c.hue] : undefined }} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body">{e.merchant ?? c?.name}</span>
                      <span className="block text-label text-muted">{c?.name}</span>
                    </span>
                    <span className="tabular text-body font-medium">{formatEUR(e.amountCents)}</span>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </main>
  )
}
