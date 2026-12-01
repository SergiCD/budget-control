import { cancelSubscription, restoreSubscription, todayISO, type Cents, type Subscription } from '@/domain'
import { db } from './database'
import { markDataAsOwn } from './seed'

/**
 * Writes the screens perform. Each one is a small transaction over a single
 * record; useLiveQuery picks the change up everywhere it is shown. Every write
 * marks the data as the person's own, so the demo is never refreshed over it.
 */

export async function setCategoryBudget(categoryId: string, monthlyBudgetCents: Cents): Promise<void> {
  if (!Number.isInteger(monthlyBudgetCents) || monthlyBudgetCents < 0)
    throw new RangeError('Budget must be whole cents, 0 or more')
  markDataAsOwn()
  await db.categories.update(categoryId, { monthlyBudgetCents })
}

/** Cancels and returns the status it had, so the caller can offer an undo. */
export async function cancel(subscriptionId: string): Promise<Subscription['status'] | null> {
  markDataAsOwn()
  return db.transaction('rw', db.subscriptions, async () => {
    const sub = await db.subscriptions.get(subscriptionId)
    if (!sub) return null
    await db.subscriptions.put(cancelSubscription(sub, todayISO()))
    return sub.status
  })
}

export async function undoCancel(subscriptionId: string, previous: Subscription['status']): Promise<void> {
  markDataAsOwn()
  await db.transaction('rw', db.subscriptions, async () => {
    const sub = await db.subscriptions.get(subscriptionId)
    if (sub) await db.subscriptions.put(restoreSubscription(sub, previous))
  })
}
