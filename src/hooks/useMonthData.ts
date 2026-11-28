import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '@/db/database'
import { monthOf, spentByCategory, todayISO } from '@/domain'

/** Everything the main screens read, live from IndexedDB, plus this month's spend per category. */
export function useMonthData() {
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const expenses = useLiveQuery(() => db.expenses.toArray(), [])
  const subscriptions = useLiveQuery(() => db.subscriptions.toArray(), [])
  const today = todayISO()
  const month = monthOf(today)
  const spent = useMemo(() => spentByCategory(expenses ?? [], month), [expenses, month])

  return {
    ready: categories !== undefined && expenses !== undefined && subscriptions !== undefined,
    today,
    month,
    categories: categories ?? [],
    expenses: expenses ?? [],
    subscriptions: subscriptions ?? [],
    spent,
  }
}

export type MonthData = ReturnType<typeof useMonthData>
