import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { addExpense, deleteExpense, updateExpense } from './actions'
import type { ExpenseDraft } from '@/domain'
import { db } from './database'

const today = '2026-12-04'

/** Saves a valid expense for a test to work on and returns its id. Pass fields to change. */
async function savedExpense(over: Partial<ExpenseDraft> = {}): Promise<string> {
  const result = await addExpense({ amount: '10', date: today, categoryId: 'food', ...over }, today)
  if (!result.ok) throw new Error('test setup: the expense should be valid')
  return result.id
}

// Every test starts from the same small, known database.
beforeEach(async () => {
  await Promise.all([db.categories.clear(), db.expenses.clear(), db.subscriptions.clear()])
  await db.categories.add({ id: 'food', name: 'Comida', icon: 'shopping-cart', hue: 'food', monthlyBudgetCents: 40000 })
})

describe('addExpense', () => {
  it('saves a valid expense and returns its id', async () => {
    const result = await addExpense({ amount: '12,50', date: today, categoryId: 'food', merchant: 'Mercadona' }, today)

    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(await db.expenses.get(result.id)).toEqual({
      id: result.id,
      amountCents: 1250,
      date: today,
      categoryId: 'food',
      merchant: 'Mercadona',
    })
  })

  it('saves nothing and returns the errors when the draft is invalid', async () => {
    const result = await addExpense({ amount: '', date: today, categoryId: 'food' }, today)

    expect(result).toEqual({ ok: false, errors: { amount: 'amount.missing' } })
    expect(await db.expenses.count()).toBe(0)
  })

  it('rejects a category that is not in the database', async () => {
    const result = await addExpense({ amount: '5', date: today, categoryId: 'travel' }, today)

    expect(result).toEqual({ ok: false, errors: { category: 'category.unknown' } })
    expect(await db.expenses.count()).toBe(0)
  })
})

describe('deleteExpense', () => {
  it('deletes the expense with that id', async () => {
    const id = await savedExpense()

    expect(await deleteExpense(id)).toBe(true)
    expect(await db.expenses.get(id)).toBeUndefined()
  })

  it('does nothing and says so when the id does not exist', async () => {
    expect(await deleteExpense('not-there')).toBe(false)
  })

  it('leaves every other expense untouched', async () => {
    const keep = await savedExpense()
    const drop = await savedExpense({ amount: '20' })

    await deleteExpense(drop)

    expect(await db.expenses.count()).toBe(1)
    expect(await db.expenses.get(keep)).toBeDefined()
  })
})

describe('updateExpense', () => {
  it('saves the changes and keeps the same id', async () => {
    const id = await savedExpense({ merchant: 'Bar' })

    const result = await updateExpense(id, { amount: '15,40', date: '2026-12-03', categoryId: 'food' }, today)

    expect(result).toEqual({ ok: true, id })
    expect(await db.expenses.get(id)).toEqual({ id, amountCents: 1540, date: '2026-12-03', categoryId: 'food' })
    expect(await db.expenses.count()).toBe(1)
  })

  it('changes nothing and returns the errors when the draft is invalid', async () => {
    const id = await savedExpense({ merchant: 'Bar' })

    const result = await updateExpense(id, { amount: 'abc', date: today, categoryId: 'food' }, today)

    expect(result).toEqual({ ok: false, errors: { amount: 'amount.invalid' } })
    expect((await db.expenses.get(id))?.amountCents).toBe(1000)
  })

  it('says the expense no longer exists instead of creating a new one', async () => {
    const result = await updateExpense('gone', { amount: '5', date: today, categoryId: 'food' }, today)

    expect(result).toEqual({ ok: false, errors: { expense: 'expense.notFound' } })
    expect(await db.expenses.count()).toBe(0)
  })
})
