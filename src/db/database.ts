import Dexie, { type EntityTable } from 'dexie'
import type { Category, Expense, Subscription } from '@/domain'

/**
 * Local-first storage in IndexedDB. Each version() call is a migration:
 * never edit a published version, add a new one below it.
 */
export class BudgetDB extends Dexie {
  categories!: EntityTable<Category, 'id'>
  expenses!: EntityTable<Expense, 'id'>
  subscriptions!: EntityTable<Subscription, 'id'>

  constructor(name = 'budget-control') {
    super(name)
    this.version(1).stores({
      categories: 'id, hue',
      // [categoryId+date] serves "this category, this month" without a full scan.
      expenses: 'id, date, categoryId, subscriptionId, [categoryId+date]',
      subscriptions: 'id, status, nextChargeAt, categoryId',
    })
  }
}

export const db = new BudgetDB()
