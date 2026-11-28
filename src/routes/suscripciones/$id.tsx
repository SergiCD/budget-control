import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { cancel, undoCancel } from '@/db/actions'
import { formatEUR, monthlyEquivalent, relativeDay, subscriptionsMonthlyTotal, type Subscription } from '@/domain'
import { DetailLayout } from '@/features/detail/DetailLayout'
import { NotFound } from '@/features/detail/NotFound'
import { subscriptionsView } from '@/features/home/views'
import { useMonthData } from '@/features/home/useMonthData'
import { StatefulButton, type ActionState } from '@/ui/StatefulButton'

export const Route = createFileRoute('/suscripciones/$id')({
  component: SubscriptionDetail,
})

const since = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })
const PER = { weekly: 'a la semana', monthly: 'al mes', yearly: 'al año' } as const
const EVERY = {
  weekly: 'Se renueva cada semana',
  monthly: 'Se renueva cada mes',
  yearly: 'Se renueva cada año',
} as const

function SubscriptionDetail() {
  const { id } = Route.useParams()
  const data = useMonthData()
  const navigate = useNavigate()
  // What it was before cancelling here, so "Deshacer" can put it back exactly.
  const [previous, setPrevious] = useState<Subscription['status'] | null>(null)
  const [state, setState] = useState<ActionState>('idle')
  const items = useMemo(() => subscriptionsView(data, undefined, id).items, [data, id])

  if (!data.ready) return null
  const sub = data.subscriptions.find((s) => s.id === id)
  if (!sub) return <NotFound back="suscripciones" what="Esta suscripción" />

  const price = `${formatEUR(sub.amountCents)} ${PER[sub.cadence]}`
  const monthly = monthlyEquivalent(sub.amountCents, sub.cadence)
  const total = subscriptionsMonthlyTotal(data.subscriptions)
  const cancelled = sub.status === 'cancelled'
  const wasTrial = sub.status === 'trial' || previous === 'trial'

  const eyebrow = cancelled ? 'Cancelada' : sub.status === 'trial' ? 'Prueba gratuita' : EVERY[sub.cadence]
  const [y, m] = sub.startedAt.split('-').map(Number) as [number, number]
  const sentence = cancelled
    ? wasTrial || !sub.endsAt || sub.endsAt <= data.today
      ? 'No pagarás nada más.'
      : `Sigue funcionando hasta ${relativeDay(data.today, sub.endsAt)}. No pagarás nada más.`
    : sub.status === 'trial' && sub.trialEndsAt
      ? `Gratis hasta ${relativeDay(data.today, sub.trialEndsAt)}; después, ${price}.`
      : `Desde ${since.format(new Date(y, m - 1, 1))}, ${price}.`

  const back = () => navigate({ to: '/', search: { vista: 'suscripciones' } })
  const restore = async () => {
    await undoCancel(id, previous ?? 'active')
    setPrevious(null)
    setState('idle')
  }

  return (
    <DetailLayout
      backTo="suscripciones"
      eyebrow={eyebrow}
      title={sub.name}
      sentence={sentence}
      items={items}
      focusId={id}
      // Share of all subscriptions, so the ring answers "how much of that total is this one?"
      ring={cancelled || total === 0 ? null : { value: monthly / total, label: formatEUR(sub.amountCents) }}
      actions={
        cancelled && state !== 'done' ? (
          <StatefulButton
            key="restore"
            labels={{ idle: 'Reactivar', busy: 'Reactivando…', done: 'Reactivada' }}
            onRun={restore}
          />
        ) : (
          <>
            {state === 'done' ? (
              <button
                type="button"
                onClick={restore}
                className="h-[50px] rounded-pill bg-surface text-body font-medium text-ink shadow-[var(--shadow-glass)] transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-[.97]"
              >
                Deshacer
              </button>
            ) : (
              <button
                type="button"
                onClick={back}
                className="h-[50px] rounded-pill bg-surface text-body font-medium text-ink shadow-[var(--shadow-glass)] transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-[.97]"
              >
                Mantener por {price}
              </button>
            )}
            <StatefulButton
              key="cancel"
              labels={{
                idle: sub.status === 'trial' ? 'Cancelar la prueba' : `Cancelar ${sub.name}`,
                busy: 'Cancelando…',
                done: 'Cancelada',
              }}
              state={state}
              onStateChange={setState}
              onRun={async () => {
                setPrevious(await cancel(id))
              }}
            />
          </>
        )
      }
    />
  )
}
