import { addDays, addMonths, monthOf, parseISODate, shiftCharge, todayISO, type ISODate } from '@/domain'
import type { Category, Expense, Subscription } from '@/domain'
import type { BudgetDB } from './database'

/** A demo subscription: most are active and filed under Suscripciones. */
const sub = (s: Omit<Subscription, 'categoryId' | 'status'> & Partial<Subscription>): Subscription => ({
  categoryId: 'subs',
  status: 'active',
  ...s,
})

/**
 * Demo data for the portfolio build: a believable month for one person in
 * Spain, generated relative to today so it never looks stale.
 */
export function buildSeed(today: ISODate = todayISO()) {
  const categories: Category[] = [
    { id: 'home', name: 'Hogar', icon: 'house', hue: 'home', monthlyBudgetCents: 70000 },
    { id: 'food', name: 'Comida y súper', icon: 'shopping-cart', hue: 'food', monthlyBudgetCents: 40000 },
    { id: 'fun', name: 'Ocio', icon: 'ticket', hue: 'fun', monthlyBudgetCents: 15000 },
    { id: 'move', name: 'Transporte', icon: 'bus', hue: 'move', monthlyBudgetCents: 12000 },
    { id: 'subs', name: 'Suscripciones', icon: 'refresh-cw', hue: 'subs', monthlyBudgetCents: 8000 },
    { id: 'shop', name: 'Compras', icon: 'shopping-bag', hue: 'shop', monthlyBudgetCents: 10000 },
    { id: 'health', name: 'Salud', icon: 'heart', hue: 'health', monthlyBudgetCents: 5000 },
  ]

  const month = monthOf(today)
  const day = (d: number): ISODate => `${month}-${String(d).padStart(2, '0')}`
  const upTo = Number(today.slice(8, 10))

  // [day of month, category, cents, merchant]
  const rows: [number, string, number, string][] = [
    [1, 'home', 62000, 'Alquiler'],
    [2, 'food', 6840, 'Mercadona'],
    [3, 'move', 2000, 'Abono T-usual'],
    [4, 'fun', 2400, 'Cine Verdi'],
    [5, 'food', 1290, 'Panadería'],
    [6, 'home', 4380, 'Iberdrola'],
    [8, 'food', 5210, 'Bonpreu'],
    [9, 'shop', 3499, 'Decathlon'],
    [10, 'fun', 4600, 'Bar Calders'],
    [12, 'health', 1850, 'Farmacia'],
    [13, 'food', 7420, 'Mercadona'],
    [15, 'move', 3200, 'Cabify'],
    [16, 'fun', 6500, 'Entradas concierto'],
    [18, 'food', 2380, 'Fruteria'],
    [19, 'shop', 2900, 'Fnac'],
    [20, 'home', 2990, 'Digi fibra'],
    [21, 'food', 6150, 'Bonpreu'],
    [22, 'fun', 3200, 'Restaurante'],
    [24, 'move', 4500, 'Gasolina'],
    [26, 'food', 3960, 'Mercadona'],
    [27, 'fun', 1800, 'Libros'],
  ]
  const expenses: Expense[] = rows
    .filter(([d]) => d <= upTo)
    .map(([d, categoryId, amountCents, merchant], i) => ({
      id: `e${i}`,
      date: day(d),
      categoryId,
      amountCents,
      merchant,
    }))

  const subscriptions: Subscription[] = [
    sub({
      id: 'netflix',
      name: 'Netflix',
      brand: 'netflix',
      amountCents: 1399,
      cadence: 'monthly',
      startedAt: '2021-03-14',
      nextChargeAt: addDays(today, 6),
    }),
    sub({
      id: 'spotify',
      name: 'Spotify',
      brand: 'spotify',
      amountCents: 1199,
      cadence: 'monthly',
      startedAt: '2019-03-02',
      nextChargeAt: addDays(today, 4),
    }),
    sub({
      id: 'icloud',
      name: 'iCloud+',
      brand: 'icloud',
      amountCents: 299,
      cadence: 'monthly',
      startedAt: '2022-06-20',
      nextChargeAt: addDays(today, 12),
    }),
    sub({
      id: 'notion',
      name: 'Notion',
      brand: 'notion',
      amountCents: 1000,
      cadence: 'monthly',
      startedAt: '2024-02-09',
      nextChargeAt: addDays(today, 9),
      lastUsedAt: addMonths(today, -3),
    }),
    sub({
      id: 'figma',
      name: 'Figma',
      brand: 'figma',
      amountCents: 1500,
      cadence: 'monthly',
      startedAt: addDays(today, -26),
      nextChargeAt: addDays(today, 4),
      status: 'trial',
      trialEndsAt: addDays(today, 3),
    }),
    sub({
      id: 'youtube',
      name: 'YouTube Premium',
      brand: 'youtube',
      amountCents: 1399,
      cadence: 'monthly',
      startedAt: '2023-09-01',
      nextChargeAt: addDays(today, 15),
    }),
    sub({
      id: 'gym',
      name: 'Gimnasio',
      amountCents: 39900,
      cadence: 'yearly',
      startedAt: '2025-01-10',
      nextChargeAt: '2027-01-10',
      categoryId: 'health',
    }),
  ]

  // Charges already taken this month are real expenses, linked to their subscription.
  for (const s of subscriptions) {
    if (s.status !== 'active') continue
    const last = shiftCharge(s.nextChargeAt, s.cadence, parseISODate(s.startedAt).d, -1)
    if (monthOf(last) === month && last <= today) {
      expenses.push({
        id: `charge-${s.id}-${last}`,
        date: last,
        categoryId: s.categoryId,
        amountCents: s.amountCents,
        merchant: s.name,
        subscriptionId: s.id,
      })
    }
  }

  return { categories, expenses, subscriptions }
}

/** Fills an empty database with the demo month. Does nothing if data already exists. */
export async function seedIfEmpty(database: BudgetDB, today?: ISODate): Promise<boolean> {
  if ((await database.categories.count()) > 0) return false
  const { categories, expenses, subscriptions } = buildSeed(today)
  await database.transaction('rw', database.categories, database.expenses, database.subscriptions, async () => {
    await database.categories.bulkAdd(categories)
    await database.expenses.bulkAdd(expenses)
    await database.subscriptions.bulkAdd(subscriptions)
  })
  return true
}

/** Wipes everything and loads the demo month again. Used by "Reset demo" in settings. */
export async function resetToDemo(database: BudgetDB, today?: ISODate): Promise<void> {
  await database.transaction('rw', database.categories, database.expenses, database.subscriptions, async () => {
    await Promise.all([database.categories.clear(), database.expenses.clear(), database.subscriptions.clear()])
  })
  await seedIfEmpty(database, today)
}
