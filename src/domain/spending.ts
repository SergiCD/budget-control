import type { Cents } from './money'
import { monthOf, type MonthKey } from './dates'
import { monthlyEquivalent } from './recurrence'
import type { Category, Expense, Subscription } from './schemas'

/** Total spent per category in a given month. Categories with no spend are absent. */
export function spentByCategory(expenses: readonly Expense[], month: MonthKey): Map<string, Cents> {
  const totals = new Map<string, Cents>()
  for (const e of expenses) {
    if (monthOf(e.date) !== month) continue
    totals.set(e.categoryId, (totals.get(e.categoryId) ?? 0) + e.amountCents)
  }
  return totals
}

export function totalSpent(expenses: readonly Expense[], month: MonthKey): Cents {
  let total = 0
  for (const cents of spentByCategory(expenses, month).values()) total += cents
  return total
}

export type BudgetProgress = {
  spentCents: Cents
  budgetCents: Cents
  /** 0..1+ — can exceed 1 when over budget. Null when the category has no budget. */
  ratio: number | null
  over: boolean
}

export function budgetProgress(category: Category, spentCents: Cents): BudgetProgress {
  const budgetCents = category.monthlyBudgetCents
  if (budgetCents === 0) return { spentCents, budgetCents, ratio: null, over: false }
  const ratio = spentCents / budgetCents
  return { spentCents, budgetCents, ratio, over: ratio > 1 }
}

/** What the active and trial subscriptions add up to per month once every trial converts. */
export function subscriptionsMonthlyTotal(subs: readonly Subscription[]): Cents {
  return subs
    .filter((s) => s.status !== 'cancelled')
    .reduce((sum, s) => sum + monthlyEquivalent(s.amountCents, s.cadence), 0)
}
