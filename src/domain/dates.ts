/**
 * Calendar dates are plain "YYYY-MM-DD" strings in the user's local calendar.
 * Expenses happen on a day, not at an instant, so keeping time zones out of
 * the data avoids a whole class of off-by-one-day bugs. Being fixed-width,
 * they also sort and compare correctly as plain strings.
 */
export type ISODate = string
/** A calendar month, "YYYY-MM". */
export type MonthKey = string

const pad = (n: number) => String(n).padStart(2, '0')

export function toISODate(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayISO(): ISODate {
  return toISODate(new Date())
}

/** True for a real calendar day in YYYY-MM-DD form: "2028-02-29" yes, "2026-02-30" no. */
export function isValidISODate(value: string): value is ISODate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m)
}

export function parseISODate(date: ISODate): { y: number; m: number; d: number } {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return { y, m, d }
}

export function monthOf(date: ISODate): MonthKey {
  return date.slice(0, 7)
}

export function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate()
}

/**
 * Adds whole months, keeping the anchor day when the target month has it and
 * clamping to the last day when it doesn't (Jan 31 → Feb 28 → Mar 31).
 */
export function addMonths(date: ISODate, months: number, anchorDay?: number): ISODate {
  const { y, m, d } = parseISODate(date)
  const total = y * 12 + (m - 1) + months
  const ny = Math.floor(total / 12)
  const nm = (total % 12) + 1
  const day = Math.min(anchorDay ?? d, daysInMonth(ny, nm))
  return `${ny}-${pad(nm)}-${pad(day)}`
}

export function addDays(date: ISODate, days: number): ISODate {
  const { y, m, d } = parseISODate(date)
  return toISODate(new Date(y, m - 1, d + days))
}

/** Whole days from a to b (negative if b is earlier). */
export function daysBetween(a: ISODate, b: ISODate): number {
  const pa = parseISODate(a)
  const pb = parseISODate(b)
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.d) - Date.UTC(pa.y, pa.m - 1, pa.d)) / 86_400_000)
}

const monthFormat = new Intl.DateTimeFormat('es-ES', { month: 'long' })

/** "noviembre" for "2026-11". */
export function monthName(month: MonthKey): string {
  const [y, m] = month.split('-').map(Number) as [number, number]
  return monthFormat.format(new Date(y, m - 1, 1))
}
