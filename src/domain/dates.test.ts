import { describe, expect, it } from 'vitest'
import { addMonths, daysBetween, isValidISODate, monthName, monthOf } from './dates'

describe('addMonths', () => {
  it('clamps to the end of shorter months and recovers the anchor day', () => {
    const feb = addMonths('2026-01-31', 1)
    expect(feb).toBe('2026-02-28')
    expect(addMonths(feb, 1, 31)).toBe('2026-03-31')
  })
  it('handles leap years and year boundaries', () => {
    expect(addMonths('2027-12-29', 2)).toBe('2028-02-29')
    expect(addMonths('2026-03-15', -3)).toBe('2025-12-15')
  })
})

describe('daysBetween', () => {
  it('counts calendar days regardless of DST', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-12-01', '2026-11-28')).toBe(-3)
  })
})

it('monthOf keeps year and month', () => {
  expect(monthOf('2026-11-28')).toBe('2026-11')
})

it('monthName speaks Spanish', () => {
  expect(monthName('2026-11')).toBe('noviembre')
  expect(monthName('2027-01')).toBe('enero')
})

describe('isValidISODate', () => {
  it('accepts real days, leap days included', () => {
    expect(isValidISODate('2026-11-29')).toBe(true)
    expect(isValidISODate('2028-02-29')).toBe(true)
  })
  it.each(['2026-02-30', '2027-02-29', '2026-13-01', '2026-00-10', '2026-11-1', '29/11/2026', ''])(
    'rejects %j',
    (v) => {
      expect(isValidISODate(v)).toBe(false)
    },
  )
})
