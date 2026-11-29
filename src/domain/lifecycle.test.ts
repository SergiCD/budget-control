import { describe, expect, it } from 'vitest'
import { cancelSubscription, restoreSubscription } from './lifecycle'
import type { Subscription } from './schemas'

const sub = (over: Partial<Subscription> = {}): Subscription => ({
  id: 's',
  name: 'Spotify',
  amountCents: 1199,
  cadence: 'monthly',
  startedAt: '2019-03-02',
  nextChargeAt: '2026-12-02',
  status: 'active',
  categoryId: 'subs',
  ...over,
})
const today = '2026-11-28'

describe('cancelSubscription', () => {
  it('keeps a paid plan until the day before the next charge', () => {
    expect(cancelSubscription(sub(), today)).toMatchObject({ status: 'cancelled', endsAt: '2026-12-01' })
  })
  it('ends a trial today, so it never bills', () => {
    const trial = sub({ status: 'trial', trialEndsAt: '2026-12-01' })
    expect(cancelSubscription(trial, today)).toMatchObject({ status: 'cancelled', endsAt: today })
  })
  it('never sets an end date in the past', () => {
    expect(cancelSubscription(sub({ nextChargeAt: today }), today).endsAt).toBe(today)
  })
  it('leaves an already cancelled subscription alone', () => {
    const done = sub({ status: 'cancelled', endsAt: '2026-11-30' })
    expect(cancelSubscription(done, today)).toBe(done)
  })
})

describe('restoreSubscription', () => {
  it('brings back the previous status and drops the end date', () => {
    const cancelled = cancelSubscription(sub({ status: 'trial', trialEndsAt: '2026-12-01' }), today)
    const back = restoreSubscription(cancelled, 'trial')
    expect(back.status).toBe('trial')
    expect(back).not.toHaveProperty('endsAt')
  })
})
