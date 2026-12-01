import { describe, expect, it } from 'vitest'
import { formatEUR, parseEuroInput } from './money'

// Intl uses a narrow no-break space before "€"; normalise it so the tests read naturally.
const plain = (s: string) => s.replace(/ | /g, ' ')

describe('formatEUR', () => {
  it('formats cents in Spanish style', () => {
    expect(plain(formatEUR(128460))).toBe('1284,60 €')
    expect(plain(formatEUR(1999))).toBe('19,99 €')
  })
  it('drops decimals for headlines', () => {
    expect(plain(formatEUR(128460, { whole: true }))).toBe('1285 €')
  })
})

describe('parseEuroInput', () => {
  it.each([
    ['12', 1200],
    ['12,5', 1250],
    ['12.50', 1250],
    ['1.234,56', 123456],
    ['1,234.56', 123456],
    ['1.234.567', 123456700],
    ['1.500', 150000],
    ['100.000', 10000000],
    [' 9,99 € ', 999],
  ])('parses %j', (raw, cents) => {
    expect(parseEuroInput(raw)).toBe(cents)
  })

  it.each(['', '0', '-5', 'abc', '12,345', '1,2,3', '12.345.6', '1234.567', '0.500', '000.500', '0.500,00'])(
    'rejects %j',
    (raw) => {
      expect(parseEuroInput(raw)).toBeNull()
    },
  )
})
