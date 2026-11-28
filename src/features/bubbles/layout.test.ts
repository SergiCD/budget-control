import { describe, expect, it } from 'vitest'
import { MIN_RADIUS, fitRadii } from './layout'

describe('fitRadii', () => {
  const items = [
    { id: 'home', amount: 62000 },
    { id: 'food', amount: 31240 },
    { id: 'health', amount: 50 },
  ]

  it('makes area proportional to amount above the minimum', () => {
    const r = fitRadii(items, 360, 480)
    const ratio = (r.get('home')! / r.get('food')!) ** 2
    expect(ratio).toBeCloseTo(62000 / 31240, 5)
  })

  it('never goes below a tappable size', () => {
    expect(fitRadii(items, 360, 480).get('health')).toBe(MIN_RADIUS)
  })

  it('caps the biggest bubble to the short side of the box', () => {
    const r = fitRadii([{ id: 'only', amount: 100 }], 300, 900)
    expect(r.get('only')).toBeLessThanOrEqual(300 * 0.3)
  })

  it('ignores zero amounts and empty boxes', () => {
    expect(fitRadii([{ id: 'x', amount: 0 }], 360, 480).size).toBe(0)
    expect(fitRadii(items, 0, 480).size).toBe(0)
  })
})
