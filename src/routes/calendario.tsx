import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'
import { addDays, chargesBetween, formatEUR, relativeDay } from '@/domain'
import { useMonthData } from '@/features/home/useMonthData'
import { brand } from '@/ui/brands'

export const Route = createFileRoute('/calendario')({
  component: Upcoming,
})

const HORIZON_DAYS = 30

type Event = { date: string; title: string; detail: string; amountCents: number | null; color: string }

/** What is coming in the next 30 days: charges and trials ending. The month grid arrives in phase 7. */
function Upcoming() {
  const { subscriptions, today, ready } = useMonthData()
  const events = useMemo(() => {
    const until = addDays(today, HORIZON_DAYS)
    const list: Event[] = []
    for (const s of subscriptions) {
      const color = brand(s.brand)?.color ?? '#5c656f'
      if (s.status === 'trial' && s.trialEndsAt && s.trialEndsAt >= today && s.trialEndsAt <= until) {
        list.push({ date: s.trialEndsAt, title: s.name, detail: 'Acaba la prueba gratuita', amountCents: null, color })
      }
      for (const date of chargesBetween(s, today, until)) {
        list.push({ date, title: s.name, detail: 'Cargo de la suscripción', amountCents: s.amountCents, color })
      }
    }
    return list.toSorted((a, b) => a.date.localeCompare(b.date))
  }, [subscriptions, today])
  const total = events.reduce((s, e) => s + (e.amountCents ?? 0), 0)

  return (
    <main className="mx-auto max-w-[480px] px-[22px] pt-[max(24px,env(safe-area-inset-top))] pb-32">
      <h1 className="text-title font-medium tracking-[-0.03em]">Próximos 30 días</h1>
      {ready && (
        <p className="mt-1 text-body text-ink-2">
          {events.length === 0 ? (
            'Nada programado.'
          ) : (
            <>
              Se cobrarán <span className="font-medium tabular text-ink">{formatEUR(total)}</span> en suscripciones.
            </>
          )}
        </p>
      )}
      <ol className="mt-6 space-y-2">
        {events.map((e, i) => (
          <li key={i} className="flex items-center gap-3 rounded-card bg-surface/70 px-4 py-3">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: e.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body">{e.title}</span>
              <span className="block text-label text-muted">
                {relativeDay(today, e.date)} · {e.detail}
              </span>
            </span>
            {e.amountCents !== null && (
              <span className="text-body font-medium tabular">{formatEUR(e.amountCents)}</span>
            )}
          </li>
        ))}
      </ol>
    </main>
  )
}
