import { daysBetween, type ISODate } from './dates'
import type { BudgetProgress } from './spending'
import type { Subscription } from './schemas'

/** A category at or past this share of its budget counts as "close to the limit". */
export const NEAR_BUDGET = 0.85
/** Renewals within this many days count as "soon". */
export const RENEWS_SOON_DAYS = 7
/** A subscription not opened for this many days counts as unused. */
export const UNUSED_DAYS = 60

export type CategoryFlags = { over: boolean; near: boolean }

export function categoryFlags(p: BudgetProgress): CategoryFlags {
  if (p.ratio === null) return { over: false, near: false }
  return { over: p.over, near: !p.over && p.ratio >= NEAR_BUDGET }
}

export type SubscriptionFlags = { renewsSoon: boolean; trial: boolean; unused: boolean; cancelled: boolean }

export function subscriptionFlags(sub: Subscription, today: ISODate): SubscriptionFlags {
  const cancelled = sub.status === 'cancelled'
  const untilCharge = daysBetween(today, sub.nextChargeAt)
  return {
    cancelled,
    trial: sub.status === 'trial',
    renewsSoon: !cancelled && untilCharge >= 0 && untilCharge <= RENEWS_SOON_DAYS,
    unused: !cancelled && !!sub.lastUsedAt && daysBetween(sub.lastUsedAt, today) >= UNUSED_DAYS,
  }
}
