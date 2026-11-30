/**
 * Money is stored as integer cents everywhere. Floats only appear at the
 * edges: when the user types an amount and when we format one for display.
 */
export type Cents = number

const eur = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const eurWhole = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
})

/**
 * Formats cents as euros in Spanish style.
 * @param whole Drop the decimals (rounded), for headlines and compact labels.
 * @example formatEUR(128460) // "1284,60 €"
 */
export function formatEUR(cents: Cents, { whole = false } = {}): string {
  return (whole ? eurWhole : eur).format(cents / 100)
}

/**
 * Parses what a person types into an amount field. Accepts "12", "12,5",
 * "12.50", "1.500" (thousands) and "1.234,56". Returns null for anything that is not a positive
 * amount with at most two decimals.
 */
export function parseEuroInput(raw: string): Cents | null {
  const s = raw.trim().replace(/\s|€/g, '')
  if (!s) return null
  // With both separators present the last one is the decimal mark;
  // with only a comma it is the decimal mark (Spanish keyboards).
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')
  const decimalAt = Math.max(lastComma, lastDot)
  const hasBoth = lastComma !== -1 && lastDot !== -1
  let normalised: string
  if (hasBoth || lastComma !== -1) {
    const integer = s.slice(0, decimalAt)
    // Separators left in the integer part must be thousands grouping: "1.234", never "1,2".
    if (/[.,]/.test(integer) && !/^[1-9]\d{0,2}([.,]\d{3})+$/.test(integer)) return null
    normalised = integer.replace(/[.,]/g, '') + '.' + s.slice(decimalAt + 1)
  } else if (lastDot !== -1 && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) {
    // Dots before groups of three are thousands, as Spanish writes them:
    // "1.500" is 1500 €, "1.234.567" too. "12.50" keeps the dot as decimals.
    normalised = s.replace(/\./g, '')
  } else {
    normalised = s
  }
  if (!/^\d+(\.\d{1,2})?$/.test(normalised)) return null
  const cents = Math.round(Number(normalised) * 100)
  return cents > 0 ? cents : null
}
