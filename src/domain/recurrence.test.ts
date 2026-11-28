import { describe, expect, it } from 'vitest'
import { chargesBetween, monthlyEquivalent } from './recurrence'
import type { Subscription } from './schemas'

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  id: 's1',
  name: 'Spotify',
  amountCents: 1199,
  cadence: 'monthly',
  startedAt: '2025-01-31',
  nextChargeAt: '2026-11-30',
  status: 'active',
  categoryId: 'subs',
  ...over,
})

describe('monthlyEquivalent', () => {
  it('normalises every cadence to a month', () => {
    expect(monthlyEquivalent(1199, 'monthly')).toBe(1199)
    expect(monthlyEquivalent(12000, 'yearly')).toBe(1000)
    expect(monthlyEquivalent(500, 'weekly')).toBe(2167)
  })
})

describe('chargesBetween', () => {
  it('keeps the start day across short months', () => {
    expect(chargesBetween(sub(), '2026-11-01', '2027-03-31')).toEqual([
      '2026-11-30',
      '2026-12-31',
      '2027-01-31',
      '2027-02-28',
      '2027-03-31',
    ])
  })

  it('never charges a cancelled subscription', () => {
    expect(chargesBetween(sub({ status: 'cancelled' }), '2026-11-01', '2027-11-01')).toEqual([])
  })

  it('skips charges that fall inside a trial', () => {
    const trial = sub({
      status: 'trial',
      startedAt: '2026-11-04',
      nextChargeAt: '2026-11-04',
      trialEndsAt: '2026-12-03',
    })
    expect(chargesBetween(trial, '2026-11-01', '2027-01-31')).toEqual(['2026-12-04', '2027-01-04'])
  })
})
