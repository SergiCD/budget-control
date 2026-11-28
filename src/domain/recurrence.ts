import type { Cents } from './money'
import { addDays, addMonths, parseISODate, type ISODate } from './dates'
import type { Cadence, Subscription } from './schemas'

// Average lengths, so a weekly or yearly price can be compared with a monthly one.
const WEEKS_PER_MONTH = 52 / 12

/**
 * What a recurring price costs per month on average, rounded to the cent.
 * @example monthlyEquivalent(1199, 'yearly') // 100
 */
export function monthlyEquivalent(amountCents: Cents, cadence: Cadence): Cents {
  switch (cadence) {
    case 'weekly':
      return Math.round(amountCents * WEEKS_PER_MONTH)
    case 'monthly':
      return amountCents
    case 'yearly':
      return Math.round(amountCents / 12)
  }
}

/** Moves a charge date by `steps` billing periods, keeping the subscription's start day. */
export function shiftCharge(date: ISODate, cadence: Cadence, anchorDay: number, steps = 1): ISODate {
  switch (cadence) {
    case 'weekly':
      return addDays(date, 7 * steps)
    case 'monthly':
      return addMonths(date, steps, anchorDay)
    case 'yearly':
      return addMonths(date, 12 * steps, anchorDay)
  }
}

/**
 * Upcoming charge dates within [from, to], both inclusive, starting at the
 * subscription's next charge. Past charges are not projected here: once they
 * happen they are recorded as expenses. Cancelled subscriptions never charge,
 * and a trial does not charge before it ends.
 */
export function chargesBetween(sub: Subscription, from: ISODate, to: ISODate): ISODate[] {
  if (sub.status === 'cancelled') return []
  const anchorDay = parseISODate(sub.startedAt).d
  const dates: ISODate[] = []
  let date = sub.nextChargeAt
  // The guard only matters for corrupt data; a weekly plan over ten years is ~520 steps.
  for (let guard = 0; date <= to && guard < 1000; guard++) {
    const billable = sub.status !== 'trial' || !sub.trialEndsAt || date > sub.trialEndsAt
    if (date >= from && billable) dates.push(date)
    date = shiftCharge(date, sub.cadence, anchorDay)
  }
  return dates
}
