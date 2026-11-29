import { addDays, type ISODate } from './dates'
import type { Subscription } from './schemas'

/**
 * Cancels a subscription the way services actually do: a paid plan keeps
 * working until the day before it would have charged again; a trial simply
 * stops, so nothing is ever billed.
 */
export function cancelSubscription(sub: Subscription, today: ISODate): Subscription {
  if (sub.status === 'cancelled') return sub
  const endsAt = sub.status === 'trial' ? today : addDays(sub.nextChargeAt, -1)
  return { ...sub, status: 'cancelled', endsAt: endsAt < today ? today : endsAt }
}

/** Undoes a cancellation, restoring the status it had (active or trial). */
export function restoreSubscription(sub: Subscription, previous: Subscription['status']): Subscription {
  if (sub.status !== 'cancelled' || previous === 'cancelled') return sub
  const { endsAt: _drop, ...rest } = sub
  return { ...rest, status: previous }
}
