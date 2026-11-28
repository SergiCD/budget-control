import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { categorySchema, expenseSchema, subscriptionSchema, totalSpent } from '@/domain'
import { BudgetDB } from './database'
import { buildSeed, resetToDemo, seedIfEmpty } from './seed'

describe('demo seed', () => {
  const seed = buildSeed('2026-11-28')

  it('only contains valid entities', () => {
    seed.categories.forEach((c) => categorySchema.parse(c))
    seed.expenses.forEach((e) => expenseSchema.parse(e))
    seed.subscriptions.forEach((s) => subscriptionSchema.parse(s))
  })

  it('never invents expenses in the future', () => {
    expect(buildSeed('2026-11-05').expenses.every((e) => e.date <= '2026-11-05')).toBe(true)
    expect(totalSpent(seed.expenses, '2026-11')).toBeGreaterThan(0)
  })

  it('records this month\'s subscription charges as linked expenses', () => {
    const charges = seed.expenses.filter((e) => e.subscriptionId)
    expect(charges.length).toBeGreaterThan(0)
    expect(charges.every((e) => e.date <= '2026-11-28' && e.date.startsWith('2026-11'))).toBe(true)
  })

  it('seeds once and can be reset', async () => {
    const db = new BudgetDB(`test-${crypto.randomUUID()}`)
    expect(await seedIfEmpty(db, '2026-11-28')).toBe(true)
    expect(await seedIfEmpty(db, '2026-11-28')).toBe(false)
    await db.expenses.clear()
    await resetToDemo(db, '2026-11-28')
    expect(await db.expenses.count()).toBe(seed.expenses.length)
  })
})
