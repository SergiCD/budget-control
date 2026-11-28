import { describe, expect, it } from 'vitest'
import { categoryFlags, subscriptionFlags } from './flags'
import type { Subscription } from './schemas'

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  id: 'n',
  name: 'Netflix',
  amountCents: 1399,
  cadence: 'monthly',
  startedAt: '2021-03-14',
  nextChargeAt: '2026-12-04',
  status: 'active',
  categoryId: 'subs',
  ...over,
})

describe('categoryFlags', () => {
  it('separates "over" from "near"', () => {
    expect(categoryFlags({ spentCents: 900, budgetCents: 1000, ratio: 0.9, over: false })).toEqual({
      over: false,
      near: true,
    })
    expect(categoryFlags({ spentCents: 1100, budgetCents: 1000, ratio: 1.1, over: true })).toEqual({
      over: true,
      near: false,
    })
    expect(categoryFlags({ spentCents: 100, budgetCents: 0, ratio: null, over: false })).toEqual({
      over: false,
      near: false,
    })
  })
})

describe('subscriptionFlags', () => {
  const today = '2026-11-28'
  it('flags renewals within a week', () => {
    expect(subscriptionFlags(sub(), today).renewsSoon).toBe(true)
    expect(subscriptionFlags(sub({ nextChargeAt: '2026-12-20' }), today).renewsSoon).toBe(false)
  })
  it('flags services not opened for two months', () => {
    expect(subscriptionFlags(sub({ lastUsedAt: '2026-08-28' }), today).unused).toBe(true)
    expect(subscriptionFlags(sub({ lastUsedAt: '2026-11-01' }), today).unused).toBe(false)
  })
  it('never flags a cancelled subscription as renewing or unused', () => {
    const f = subscriptionFlags(sub({ status: 'cancelled', lastUsedAt: '2026-01-01' }), today)
    expect(f).toMatchObject({ cancelled: true, renewsSoon: false, unused: false })
  })
})
