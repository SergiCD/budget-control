import {
  cancelSubscription,
  restoreSubscription,
  todayISO,
  validateExpenseDraft,
  type Cents,
  type DraftResult,
  type ExpenseDraft,
  type ISODate,
  type Subscription,
} from '@/domain'
import { db } from './database'
import { markDataAsOwn } from './seed'

/**
 * Writes the screens perform. Each one is a small transaction over a single
 * record; useLiveQuery picks the change up everywhere it is shown. Every write
 * marks the data as the person's own, so the demo is never refreshed over it.
 */

/** The per-field errors of the rules, plus one only saving can find: the expense is gone. */
export type SaveErrors = Extract<DraftResult, { ok: false }>['errors'] & { expense?: 'expense.notFound' }

/** What saving an expense answers: its id, or what is wrong, field by field. */
export type SaveResult = { ok: true; id: string } | { ok: false; errors: SaveErrors }

/**
 * Saves a new expense typed in the add sheet. The draft goes through the same
 * rules as the sheet (validateExpenseDraft); if they say no, nothing is stored
 * and the errors come back for the sheet to show. A person typing something
 * wrong is expected, so this never throws for it.
 *
 * @param today Injectable so tests do not depend on the real date.
 */
export async function addExpense(draft: ExpenseDraft, today: ISODate = todayISO()): Promise<SaveResult> {
  // 1. Check: the category must exist right now, so the rules get the live list.
  const categories = await db.categories.toArray()
  const result = validateExpenseDraft(draft, { today, categories })
  if (!result.ok) return result

  // 2. Mark: from the first expense someone adds, the data is theirs.
  markDataAsOwn()

  // 3. Write.
  const id = crypto.randomUUID()
  await db.expenses.add({ id, ...result.expense })
  return { ok: true, id }
}

/**
 * Saves the edit sheet over an existing expense. Same rules as adding. If the
 * expense was deleted meanwhile (another tab), nothing is saved and the sheet
 * is told so: the person's changes did not land, so they need to know.
 *
 * The form replaces the expense rather than merging into it, so a merchant or
 * note cleared in the form is cleared in storage too. The link to the
 * subscription that charged it is not part of the form and is kept.
 */
export async function updateExpense(id: string, draft: ExpenseDraft, today: ISODate = todayISO()): Promise<SaveResult> {
  const categories = await db.categories.toArray()
  const result = validateExpenseDraft(draft, { today, categories })
  if (!result.ok) return result

  // Read and write together, so the expense cannot vanish between the two.
  return db.transaction('rw', db.expenses, async (): Promise<SaveResult> => {
    const current = await db.expenses.get(id)
    if (!current) return { ok: false, errors: { expense: 'expense.notFound' } }

    markDataAsOwn()
    const { subscriptionId } = current
    await db.expenses.put({ id, ...result.expense, ...(subscriptionId && { subscriptionId }) })
    return { ok: true, id }
  })
}

/**
 * Deletes an expense. Returns whether there was one to delete: asking twice
 * (a double tap, a second tab) is not an error, because the result the person
 * wanted — the expense gone — already holds.
 */
export async function deleteExpense(id: string): Promise<boolean> {
  const removed = await db.expenses.where('id').equals(id).delete()
  if (removed === 0) return false
  markDataAsOwn()
  return true
}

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
