import { daysBetween, daysInMonth, parseISODate, type ISODate } from './dates'
import { formatEUR, type Cents } from './money'
import { budgetProgress } from './spending'
import type { Category, Subscription } from './schemas'

const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long' })
const dayMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

/** "hoy", "mañana", "el viernes" within a week, "el 4 dic." beyond. */
export function relativeDay(today: ISODate, date: ISODate): string {
  const d = daysBetween(today, date)
  const { y, m, d: day } = parseISODate(date)
  const asDate = new Date(y, m - 1, day)
  if (d === 0) return 'hoy'
  if (d === 1) return 'mañana'
  if (d > 1 && d < 7) return `el ${weekday.format(asDate)}`
  return `el ${dayMonth.format(asDate)}`
}

type HeadlineInput = {
  today: ISODate
  categories: readonly Category[]
  spent: ReadonlyMap<string, Cents>
  subscriptions: readonly Subscription[]
}

/**
 * The one sentence under the total: whatever most deserves attention right now,
 * in order of urgency. A trial about to bill beats a blown budget, which beats a
 * renewal, which beats the default "here's what's left".
 */
export function headline({ today, categories, spent, subscriptions }: HeadlineInput): string {
  const trial = subscriptions
    .filter(
      (s) =>
        s.status === 'trial' &&
        s.trialEndsAt &&
        daysBetween(today, s.trialEndsAt) >= 0 &&
        daysBetween(today, s.trialEndsAt) <= 7,
    )
    .toSorted((a, b) => a.trialEndsAt!.localeCompare(b.trialEndsAt!))[0]
  if (trial) {
    return `La prueba de ${trial.name} acaba ${relativeDay(today, trial.trialEndsAt!)}; después, ${formatEUR(trial.amountCents)} al mes.`
  }

  const over = categories
    .map((c) => ({ c, p: budgetProgress(c, spent.get(c.id) ?? 0) }))
    .filter(({ p }) => p.over)
    .toSorted((a, b) => b.p.spentCents - b.p.budgetCents - (a.p.spentCents - a.p.budgetCents))[0]
  if (over) {
    return `${over.c.name} se ha pasado ${formatEUR(over.p.spentCents - over.p.budgetCents, { whole: true })} del presupuesto.`
  }

  const renewal = subscriptions
    .filter(
      (s) =>
        s.status === 'active' && daysBetween(today, s.nextChargeAt) >= 0 && daysBetween(today, s.nextChargeAt) <= 3,
    )
    .toSorted((a, b) => a.nextChargeAt.localeCompare(b.nextChargeAt))[0]
  if (renewal) {
    return `${renewal.name} se renueva ${relativeDay(today, renewal.nextChargeAt)}: ${formatEUR(renewal.amountCents)}.`
  }

  const budget = categories.reduce((s, c) => s + c.monthlyBudgetCents, 0)
  const used = [...spent.values()].reduce((s, v) => s + v, 0)
  const { y, m, d } = parseISODate(today)
  const daysLeft = daysInMonth(y, m) - d + 1
  if (budget > used) {
    return `Te quedan ${formatEUR(budget - used, { whole: true })} de presupuesto para ${daysLeft === 1 ? 'hoy' : `${daysLeft} días`}.`
  }
  return 'Has gastado todo el presupuesto del mes.'
}
