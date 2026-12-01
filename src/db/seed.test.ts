import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { categorySchema, expenseSchema, spentByCategory, subscriptionSchema, totalSpent } from '@/domain'
import { BudgetDB } from './database'
import { buildSeed, markDataAsOwn, refreshStaleDemo, resetToDemo, seedIfEmpty, type DemoMarker } from './seed'

/** An in-memory stand-in for localStorage. */
function memoryMarker(): DemoMarker & { value: () => string | null } {
  const store = new Map<string, string>()
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, v),
    removeItem: (k) => void store.delete(k),
    value: () => store.get('budget-control:demo-month') ?? null,
  }
}

const freshDb = () => new BudgetDB(`test-${crypto.randomUUID()}`)

/** The demo's template expenses, without subscription charges (which renewals have billed depends on the date). */
const template = (today: string) => buildSeed(today).expenses.filter((e) => !e.subscriptionId)

describe('demo seed', () => {
  const seed = buildSeed('2026-11-28')

  it('only contains valid entities', () => {
    seed.categories.forEach((c) => categorySchema.parse(c))
    seed.expenses.forEach((e) => expenseSchema.parse(e))
    seed.subscriptions.forEach((s) => subscriptionSchema.parse(s))
  })

  it('never invents expenses in the future', () => {
    for (const today of ['2026-11-01', '2026-11-05', '2026-11-28', '2026-12-31']) {
      expect(buildSeed(today).expenses.every((e) => e.date <= today)).toBe(true)
    }
  })

  it('never opens empty, even on the first day of a month', () => {
    const first = buildSeed('2026-12-01')
    expect(first.expenses.every((e) => e.date === '2026-12-01')).toBe(true)
    expect(spentByCategory(first.expenses, '2026-12').size).toBeGreaterThanOrEqual(6)
  })

  it('keeps each expense on its own day once the month is far enough along', () => {
    expect(new Set(seed.expenses.map((e) => e.date)).size).toBeGreaterThan(15)
    // The template is the same month either way; only when it lands differs.
    expect(totalSpent(template('2026-11-03'), '2026-11')).toBe(totalSpent(template('2026-11-28'), '2026-11'))
  })

  it("records this month's subscription charges as linked expenses", () => {
    const charges = seed.expenses.filter((e) => e.subscriptionId)
    expect(charges.length).toBeGreaterThan(0)
    expect(charges.every((e) => e.date <= '2026-11-28' && e.date.startsWith('2026-11'))).toBe(true)
  })

  it('seeds once and can be reset', async () => {
    const db = freshDb()
    const marker = memoryMarker()
    expect(await seedIfEmpty(db, '2026-11-28', marker)).toBe(true)
    expect(await seedIfEmpty(db, '2026-11-28', marker)).toBe(false)
    await db.expenses.clear()
    await resetToDemo(db, '2026-11-28', marker)
    expect(await db.expenses.count()).toBe(seed.expenses.length)
  })
})

describe('stale demo refresh', () => {
  it('swaps an untouched demo from last month for this month', async () => {
    const db = freshDb()
    const marker = memoryMarker()
    await seedIfEmpty(db, '2026-11-28', marker)
    expect(marker.value()).toBe('2026-11')

    expect(await refreshStaleDemo(db, '2026-12-01', marker)).toBe(true)
    const months = new Set((await db.expenses.toArray()).map((e) => e.date.slice(0, 7)))
    expect([...months]).toEqual(['2026-12'])
    expect(marker.value()).toBe('2026-12')
  })

  it('leaves this month’s demo alone', async () => {
    const db = freshDb()
    const marker = memoryMarker()
    await seedIfEmpty(db, '2026-12-01', marker)
    expect(await refreshStaleDemo(db, '2026-12-20', marker)).toBe(false)
  })

  it('never replaces data someone has changed', async () => {
    const db = freshDb()
    const marker = memoryMarker()
    await seedIfEmpty(db, '2026-11-28', marker)
    markDataAsOwn(marker)
    expect(await refreshStaleDemo(db, '2026-12-01', marker)).toBe(false)
    expect((await db.expenses.toArray()).every((e) => e.date.startsWith('2026-11'))).toBe(true)
  })

  it('does nothing for data seeded before the marker existed', async () => {
    const db = freshDb()
    await seedIfEmpty(db, '2026-11-28', undefined)
    expect(await refreshStaleDemo(db, '2026-12-01', memoryMarker())).toBe(false)
  })
})
