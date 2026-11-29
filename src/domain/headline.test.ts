import { describe, expect, it } from 'vitest'
import { headline, relativeDay } from './headline'
import type { Category, Subscription } from './schemas'

const plain = (s: string) => s.replace(/ | /g, ' ')
const today = '2026-11-28' // a Saturday

const food: Category = { id: 'food', name: 'Comida', icon: 'shopping-cart', hue: 'food', monthlyBudgetCents: 40000 }
const fun: Category = { id: 'fun', name: 'Ocio', icon: 'ticket', hue: 'fun', monthlyBudgetCents: 15000 }
const sub = (over: Partial<Subscription>): Subscription => ({
  id: 's',
  name: 'Spotify',
  amountCents: 1199,
  cadence: 'monthly',
  startedAt: '2019-03-02',
  nextChargeAt: '2026-12-20',
  status: 'active',
  categoryId: 'subs',
  ...over,
})

describe('relativeDay', () => {
  it('speaks like a person', () => {
    expect(relativeDay(today, '2026-11-28')).toBe('hoy')
    expect(relativeDay(today, '2026-11-29')).toBe('mañana')
    expect(relativeDay(today, '2026-12-01')).toBe('el martes')
    expect(relativeDay(today, '2026-12-10')).toMatch(/^el 10 dic/)
  })
})

describe('headline', () => {
  const base = {
    today,
    categories: [food, fun],
    spent: new Map([['food', 20000]]),
    subscriptions: [] as Subscription[],
  }

  it('puts an ending trial first', () => {
    const trial = sub({ name: 'Figma', status: 'trial', amountCents: 1500, trialEndsAt: '2026-12-01' })
    const spent = new Map([['fun', 20000]])
    expect(plain(headline({ ...base, spent, subscriptions: [trial] }))).toBe(
      'La prueba de Figma acaba el martes; después, 15,00 € al mes.',
    )
  })

  it('then the category furthest over budget', () => {
    const spent = new Map([
      ['fun', 18500],
      ['food', 41000],
    ])
    expect(plain(headline({ ...base, spent }))).toBe('Ocio se ha pasado 35 € del presupuesto.')
  })

  it('then a renewal in the next three days', () => {
    expect(plain(headline({ ...base, subscriptions: [sub({ nextChargeAt: '2026-11-29' })] }))).toBe(
      'Spotify se renueva mañana: 11,99 €.',
    )
  })

  it('otherwise, what is left for the rest of the month', () => {
    expect(plain(headline(base))).toBe('Te quedan 350 € de presupuesto para 3 días.')
  })
})
