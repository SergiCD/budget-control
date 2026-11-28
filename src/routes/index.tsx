import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback, useMemo, useState } from 'react'
import { z } from 'zod'
import { formatEUR, headline } from '@/domain'
import { BubbleArea } from '@/features/bubbles'
import { FilterChips } from '@/features/home/FilterChips'
import { useMonthData } from '@/features/home/useMonthData'
import { VIEWS, categoriesView, subscriptionsView, type ViewId } from '@/features/home/views'
import { RollingNumber } from '@/ui/RollingNumber'
import { SegmentedControl } from '@/ui/SegmentedControl'

// Spanish, readable URLs: /?vista=suscripciones&filtro=pruebas. Both optional so
// plain links to "/" stay valid; an unknown value falls back to the default view.
const searchSchema = z.object({
  vista: z.enum(['categorias', 'suscripciones']).optional().catch(undefined),
  filtro: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: Home,
})

const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' })

function Home() {
  const { vista = 'categorias', filtro } = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const data = useMonthData()
  const [selected, setSelected] = useState<string | null>(null)

  const view = useMemo(
    () => (vista === 'suscripciones' ? subscriptionsView(data, filtro) : categoriesView(data, filtro, monthName.format(new Date()))),
    [data, vista, filtro],
  )
  const context = useMemo(
    () => headline({ today: data.today, categories: data.categories, spent: data.spent, subscriptions: data.subscriptions }),
    [data],
  )
  const focusLine = selected ? view.describe(selected) : null

  const onSelect = useCallback((id: string) => setSelected((cur) => (cur === id ? null : id)), [])
  const setView = (next: ViewId) => {
    setSelected(null)
    navigate({ search: { vista: next }, replace: true })
  }
  const toggleFilter = (id: string) => navigate({ search: (s) => ({ ...s, filtro: s.filtro === id ? undefined : id }), replace: true })

  return (
    <main className="mx-auto flex h-dvh max-w-[480px] flex-col px-[22px] pb-[calc(84px+max(16px,env(safe-area-inset-bottom)))] pt-[max(24px,env(safe-area-inset-top))]">
      <header className="relative z-10">
        <h1 className="text-label font-medium text-muted">{view.label}</h1>
        <p className="mt-1 text-total font-medium leading-tight">
          {data.ready ? <RollingNumber value={view.total} format={(v) => formatEUR(v)} className="tabular" /> : '—'}
        </p>
        <p className="mt-1.5 min-h-[2lh] max-w-[32ch] text-[15px] leading-snug text-ink-2" aria-live="polite">
          {data.ready ? (focusLine ?? context) : ''}
        </p>
        <SegmentedControl label="Vista" options={VIEWS} value={vista} onChange={setView} className="mt-4" />
      </header>

      <BubbleArea items={view.items} onSelect={onSelect} className="my-3 min-h-0 flex-1" />

      <FilterChips chips={view.chips} active={filtro} onToggle={toggleFilter} />
    </main>
  )
}
