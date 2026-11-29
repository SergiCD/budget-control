import { describe, expect, it } from 'vitest'
import { budgetProgress, projectMonthEnd, spentByCategory, subscriptionsMonthlyTotal, totalSpent } from './spending'
import type { Category, Expense, Subscription } from './schemas'

const e = (id: string, categoryId: string, amountCents: number, date: string): Expense => ({
  id,
  categoryId,
  amountCents,
  date,
})
const expenses = [
  e('1', 'food', 4520, '2026-11-02'),
  e('2', 'food', 1280, '2026-11-15'),
  e('3', 'home', 62000, '2026-11-01'),
  e('4', 'food', 9900, '2026-10-30'),
]

describe('spending', () => {
  it('groups a month by category and ignores other months', () => {
    expect(spentByCategory(expenses, '2026-11')).toEqual(
      new Map([
        ['food', 5800],
        ['home', 62000],
      ]),
    )
    expect(totalSpent(expenses, '2026-11')).toBe(67800)
  })

  it('reports budget progress, including going over', () => {
    const food: Category = { id: 'food', name: 'Comida', icon: 'shopping-cart', hue: 'food', monthlyBudgetCents: 40000 }
    expect(budgetProgress(food, 31240)).toMatchObject({ ratio: 0.781, over: false })
    expect(budgetProgress(food, 45000).over).toBe(true)
    expect(budgetProgress({ ...food, monthlyBudgetCents: 0 }, 100).ratio).toBeNull()
  })

  it('sums subscriptions per month, ignoring cancelled ones', () => {
    const base = { startedAt: '2025-01-01', nextChargeAt: '2026-12-01', categoryId: 'subs' } as const
    const subs: Subscription[] = [
      { ...base, id: 'a', name: 'A', amountCents: 1199, cadence: 'monthly', status: 'active' },
      { ...base, id: 'b', name: 'B', amountCents: 12000, cadence: 'yearly', status: 'trial' },
      { ...base, id: 'c', name: 'C', amountCents: 999, cadence: 'monthly', status: 'cancelled' },
    ]
    expect(subscriptionsMonthlyTotal(subs)).toBe(2199)
  })

  it('projects the month end from the pace so far', () => {
    expect(projectMonthEnd(30000, '2026-11-15')).toBe(60000)
    expect(projectMonthEnd(0, '2026-11-15')).toBe(0)
    expect(projectMonthEnd(31000, '2026-12-31')).toBe(31000)
  })
})
