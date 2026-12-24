/**
 * What the add sheet's keypad does to the amount being typed. The amount is
 * kept as plain text with a comma for decimals ("1500,5"), exactly what
 * parseEuroInput reads, so the rules stay the single judge of what is valid.
 */

import type { Cents } from '@/domain'

export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | ',' | 'back'

/** Six digits before the comma is 999.999 €, already above the 100.000 € limit. */
const MAX_WHOLE_DIGITS = 6

/**
 * Applies one key press. Keys that would make the amount unreadable are
 * ignored rather than rejected later: a second comma, a third decimal, a run
 * of leading zeros.
 *
 * @example press('12', ',') // "12,"
 * @example press('12,50', '3') // "12,50" (two decimals at most)
 */
export function press(amount: string, key: Key): string {
  if (key === 'back') return amount.slice(0, -1)

  const [whole, decimals] = amount.split(',')
  if (key === ',') {
    if (decimals !== undefined) return amount
    return (whole || '0') + ','
  }
  if (decimals !== undefined) return decimals.length >= 2 ? amount : amount + key
  if (whole === '0') return key
  if (whole.length >= MAX_WHOLE_DIGITS) return amount
  return amount + key
}

/** The amount as it is saved: a trailing comma means nothing, so it is dropped. */
export function toDraftAmount(amount: string): string {
  return amount.endsWith(',') ? amount.slice(0, -1) : amount
}

/**
 * A saved amount as the keypad would have typed it, to open it for editing.
 * Zero decimals are dropped, so backspacing starts at the euros.
 *
 * @example typedAmount(1250) // "12,50"
 * @example typedAmount(1200) // "12"
 */
export function typedAmount(cents: Cents): string {
  const whole = String(Math.floor(cents / 100))
  const decimals = cents % 100
  return decimals === 0 ? whole : `${whole},${String(decimals).padStart(2, '0')}`
}

/**
 * The amount as it is shown while typing, grouped in thousands the Spanish way
 * ("1.500,5"). Empty shows "0".
 */
export function displayAmount(amount: string): string {
  if (!amount) return '0'
  const [whole, decimals] = amount.split(',')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return decimals === undefined ? grouped : `${grouped},${decimals}`
}

/** Maps a physical key to a keypad key, so the sheet also works with a keyboard. */
export function keyFromKeyboard(key: string): Key | null {
  if (/^\d$/.test(key)) return key as Key
  if (key === ',' || key === '.') return ','
  if (key === 'Backspace') return 'back'
  return null
}
