import { Link, createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { MIN_DAYS_FOR_PROJECTION, budgetProgress, formatEUR, parseISODate, projectMonthEnd } from '@/domain'
import { BudgetEditor } from '@/features/detail/BudgetEditor'
import { DetailLayout } from '@/features/detail/DetailLayout'
import { NotFound } from '@/features/detail/NotFound'
import { categoriesView } from '@/features/home/views'
import { useMonthData } from '@/features/home/useMonthData'

export const Route = createFileRoute('/categorias/$id')({
  component: CategoryDetail,
})

const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' })

function CategoryDetail() {
  const { id } = Route.useParams()
  const data = useMonthData()
  const [editing, setEditing] = useState(false)
  const items = useMemo(() => categoriesView(data, undefined, monthName.format(new Date())).items, [data])

  if (!data.ready) return null
  const category = data.categories.find((c) => c.id === id)
  if (!category) return <NotFound back="categorias" what="Esta categoría" />

  const spent = data.spent.get(id) ?? 0
  const p = budgetProgress(category, spent)
  const projected = projectMonthEnd(spent, data.today)
  const late = parseISODate(data.today).d >= MIN_DAYS_FOR_PROJECTION

  const sentence =
    spent === 0
      ? 'Todavía no has gastado nada este mes.'
      : p.over
        ? `Llevas ${formatEUR(spent, { whole: true })}: ${formatEUR(spent - p.budgetCents, { whole: true })} más de lo previsto.`
        : late
          ? `Llevas ${formatEUR(spent, { whole: true })}. A este ritmo cierras el mes en ${formatEUR(projected, { whole: true })}.`
          : `Llevas ${formatEUR(spent, { whole: true })} este mes.`

  return (
    <DetailLayout
      back={{ vista: 'categorias' }}
      eyebrow={p.ratio === null ? 'Sin presupuesto' : `Presupuesto de ${monthName.format(new Date())} · ${formatEUR(p.budgetCents, { whole: true })}`}
      title={category.name}
      sentence={sentence}
      items={items}
      focusId={id}
      ring={p.ratio === null ? null : { value: p.ratio, label: formatEUR(spent, { whole: true }) }}
      actions={
        editing ? (
          <BudgetEditor categoryId={id} initial={category.monthlyBudgetCents} onClose={() => setEditing(false)} />
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="h-[50px] rounded-pill bg-surface text-body font-medium text-ink shadow-[var(--shadow-glass)] transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-[.97]"
            >
              {p.ratio === null ? 'Fijar un presupuesto' : 'Ajustar presupuesto'}
            </button>
            <Link
              to="/movimientos"
              search={{ categoria: id }}
              className="grid h-[50px] place-items-center rounded-pill bg-ink text-body font-medium text-white transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-[.97]"
            >
              Ver movimientos
            </Link>
          </>
        )
      }
    />
  )
}
