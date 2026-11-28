import { Link, createFileRoute } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback, useMemo, useState } from 'react'
import { db } from '@/db/database'
import { budgetProgress, formatEUR, monthOf, spentByCategory, todayISO, type Category } from '@/domain'
import { BubbleArea, type BubbleItem } from '@/features/bubbles'
import { CATEGORY_COLORS, categoryIcon } from '@/ui/categories'

export const Route = createFileRoute('/')({
  component: Home,
})

const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' })

function Home() {
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const expenses = useLiveQuery(() => db.expenses.toArray(), [])
  const [selected, setSelected] = useState<string | null>(null)

  const month = monthOf(todayISO())
  const spent = useMemo(() => (expenses ? spentByCategory(expenses, month) : new Map<string, number>()), [expenses, month])
  const total = [...spent.values()].reduce((a, b) => a + b, 0)

  const items = useMemo<BubbleItem[]>(
    () =>
      (categories ?? [])
        .filter((c) => (spent.get(c.id) ?? 0) > 0)
        .map((c) => ({
          visual: { id: c.id, color: CATEGORY_COLORS[c.hue], icon: categoryIcon(c.icon) },
          amount: spent.get(c.id)!,
          label: `${c.name}, ${formatEUR(spent.get(c.id)!, { whole: true })}`,
        })),
    [categories, spent],
  )
  const onSelect = useCallback((id: string) => setSelected((cur) => (cur === id ? null : id)), [])
  const focused = categories?.find((c) => c.id === selected)

  return (
    <main className="mx-auto flex h-dvh max-w-[480px] flex-col px-[22px] pb-[max(20px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))]">
      <header className="relative z-10">
        <p className="text-label font-medium text-muted">Gastado en {monthName.format(new Date())}</p>
        <p className="tabular mt-1 text-total font-medium leading-tight" aria-live="polite">
          {expenses ? formatEUR(total) : '—'}
        </p>
        <p className="mt-1.5 min-h-[2lh] max-w-[30ch] text-[15px] leading-snug text-ink-2" aria-live="polite">
          {focused ? <FocusLine category={focused} spentCents={spent.get(focused.id) ?? 0} /> : 'Toca una burbuja para ver su presupuesto, o arrástrala.'}
        </p>
      </header>

      <BubbleArea items={items} onSelect={onSelect} className="my-4 min-h-0 flex-1" />

      <footer className="relative z-10 flex justify-center">
        <Link to="/lab" className="text-label font-medium text-muted hover:text-ink">
          Laboratorio de bloques
        </Link>
      </footer>
    </main>
  )
}

function FocusLine({ category, spentCents }: { category: Category; spentCents: number }) {
  const p = budgetProgress(category, spentCents)
  if (p.ratio === null) return <>{category.name}: {formatEUR(spentCents)} este mes.</>
  return (
    <>
      {category.name}: {formatEUR(spentCents, { whole: true })} de {formatEUR(p.budgetCents, { whole: true })}
      {p.over ? <span className="text-accent"> · te has pasado</span> : ` · ${Math.round(p.ratio * 100)} %`}
    </>
  )
}
