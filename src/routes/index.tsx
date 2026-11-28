import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useCallback, useMemo } from 'react'
import { z } from 'zod'
import { formatEUR, headline, monthName } from '@/domain'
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

function Home() {
  const { vista = 'categorias', filtro } = Route.useSearch()
  const navigate = useNavigate({ from: '/' })
  const data = useMonthData()

  const view = useMemo(
    () =>
      vista === 'suscripciones' ? subscriptionsView(data, filtro) : categoriesView(data, filtro, monthName(data.month)),
    [data, vista, filtro],
  )
  const context = useMemo(
    () =>
      headline({
        today: data.today,
        categories: data.categories,
        spent: data.spent,
        subscriptions: data.subscriptions,
      }),
    [data],
  )
  // A tap opens the bubble's detail; the stage carries the same bubble across.
  const onSelect = useCallback(
    (id: string) =>
      vista === 'suscripciones'
        ? navigate({ to: '/suscripciones/$id', params: { id } })
        : navigate({ to: '/categorias/$id', params: { id } }),
    [navigate, vista],
  )
  const setView = (next: ViewId) => navigate({ search: { vista: next }, replace: true })
  const toggleFilter = (id: string) =>
    navigate({ search: (s) => ({ ...s, filtro: s.filtro === id ? undefined : id }), replace: true })

  return (
    <main className="mx-auto flex h-dvh max-w-[480px] flex-col px-[22px] pt-[max(24px,env(safe-area-inset-top))] pb-[calc(84px+max(16px,env(safe-area-inset-bottom)))]">
      <header className="relative z-10">
        <h1 className="text-label font-medium text-muted">{view.label}</h1>
        <p className="mt-1 text-total leading-tight font-medium">
          {data.ready ? <RollingNumber value={view.total} format={(v) => formatEUR(v)} className="tabular" /> : '—'}
        </p>
        <p className="mt-1.5 min-h-[2lh] max-w-[32ch] text-[15px] leading-snug text-ink-2" aria-live="polite">
          {data.ready ? context : ''}
        </p>
        <SegmentedControl label="Vista" options={VIEWS} value={vista} onChange={setView} className="mt-4" />
      </header>

      <BubbleArea
        items={view.items}
        label={vista === 'suscripciones' ? 'Suscripciones' : 'Gasto por categoría'}
        onSelect={onSelect}
        className="my-3 min-h-0 flex-1"
      />

      <FilterChips chips={view.chips} active={filtro} onToggle={toggleFilter} />
    </main>
  )
}
