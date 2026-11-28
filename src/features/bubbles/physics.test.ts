import { describe, expect, it } from 'vitest'
import { createWorld, hitTest, isSettled, setFocus, settle, step, syncBodies, type World } from './physics'

const box = { left: 0, top: 0, right: 360, bottom: 480 }
const specs = [
  { id: 'home', radius: 64 },
  { id: 'food', radius: 48 },
  { id: 'fun', radius: 40 },
  { id: 'move', radius: 36 },
  { id: 'subs', radius: 30 },
  { id: 'shop', radius: 28 },
  { id: 'health', radius: 24 },
]

function settled(): World {
  const world = createWorld(box)
  syncBodies(world, specs)
  settle(world)
  return world
}

function worstOverlap(world: World): number {
  let worst = 0
  for (const [i, a] of world.bodies.entries())
    for (const b of world.bodies.slice(i + 1)) worst = Math.max(worst, a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y))
  return worst
}

describe('bubble physics', () => {
  it('settles into a cluster with no overlaps', () => {
    const world = settled()
    expect(isSettled(world)).toBe(true)
    expect(worstOverlap(world)).toBeLessThan(0.5)
  })

  it('keeps every bubble inside the box', () => {
    for (const b of settled().bodies) {
      expect(b.x - b.r).toBeGreaterThanOrEqual(box.left)
      expect(b.x + b.r).toBeLessThanOrEqual(box.right)
      expect(b.y - b.r).toBeGreaterThanOrEqual(box.top)
      expect(b.y + b.r).toBeLessThanOrEqual(box.bottom)
    }
  })

  it('makes room when a bubble grows', () => {
    const world = settled()
    syncBodies(
      world,
      specs.map((s) => (s.id === 'fun' ? { ...s, radius: 70 } : s)),
    )
    settle(world)
    expect(world.bodies.find((b) => b.id === 'fun')!.r).toBeCloseTo(70, 0)
    expect(worstOverlap(world)).toBeLessThan(0.5)
  })

  it('keeps positions of existing bubbles and shrinks removed ones away', () => {
    const world = settled()
    const before = { ...world.bodies.find((b) => b.id === 'home')! }
    syncBodies(
      world,
      specs.filter((s) => s.id !== 'health'),
    )
    const home = world.bodies.find((b) => b.id === 'home')!
    expect([home.x, home.y]).toEqual([before.x, before.y])
    expect(world.bodies.find((b) => b.id === 'health')).toMatchObject({ leaving: true, targetR: 0 })
    settle(world)
    expect(world.bodies.map((b) => b.id)).not.toContain('health')
  })

  it('grows new bubbles in from nothing, one after another', () => {
    const world = createWorld(box)
    syncBodies(world, specs)
    expect(world.bodies.every((b) => b.r === 0)).toBe(true)
    const delays = world.bodies.map((b) => b.delay ?? 0)
    expect(new Set(delays).size).toBe(specs.length)
  })

  it('swaps one whole set for another without flinging anything', () => {
    const world = settled()
    const other = specs.map((s, i) => ({ id: `sub-${i}`, radius: s.radius * 0.9 }))
    syncBodies(world, other)
    let fastest = 0
    for (let f = 0; f < 600; f++) {
      step(world, 1)
      for (const b of world.bodies) fastest = Math.max(fastest, Math.hypot(b.vx, b.vy))
    }
    expect(fastest).toBeLessThanOrEqual(6)
    expect(world.bodies.map((b) => b.id).toSorted()).toEqual(other.map((o) => o.id).toSorted())
    expect(worstOverlap(world)).toBeLessThan(0.5)
  })

  it('lets a returning bubble come back as new', () => {
    const world = settled()
    syncBodies(
      world,
      specs.filter((s) => s.id !== 'fun'),
    )
    syncBodies(world, specs)
    const fun = world.bodies.filter((b) => b.id === 'fun')
    expect(fun).toHaveLength(1)
    expect(fun[0]!.leaving).toBeFalsy()
  })

  it('pulls a grabbed bubble to the pointer and lets it settle back after release', () => {
    const world = settled()
    world.grab = { id: 'shop', x: 40, y: 440 }
    for (let i = 0; i < 120; i++) step(world, 1)
    const shop = world.bodies.find((b) => b.id === 'shop')!
    expect(Math.hypot(shop.x - 40, shop.y - 440)).toBeLessThan(12)
    expect(isSettled(world)).toBe(false)
    world.grab = null
    settle(world)
    expect(isSettled(world)).toBe(true)
  })

  it('hit-tests the bubble under a point', () => {
    const world = settled()
    const food = world.bodies.find((b) => b.id === 'food')!
    expect(hitTest(world, food.x, food.y)?.id).toBe('food')
    expect(hitTest(world, -50, -50)).toBeNull()
  })

  it('brings a focused bubble to its point, blurs the rest and clears it again', () => {
    const world = settled()
    const point = { x: 180, y: 220 }
    setFocus(world, { id: 'subs', ...point })
    syncBodies(
      world,
      specs.map((s) => (s.id === 'subs' ? { ...s, radius: 100 } : s)),
    )
    settle(world)
    const subs = world.bodies.find((b) => b.id === 'subs')!
    expect(Math.hypot(subs.x - point.x, subs.y - point.y)).toBeLessThan(2)
    expect(subs.r).toBeCloseTo(100, 0)
    expect(subs.blur).toBe(0)
    expect(world.bodies.filter((b) => b.id !== 'subs').every((b) => b.blur === 1)).toBe(true)
    expect(worstOverlap(world)).toBeLessThan(0.5)

    setFocus(world, null)
    syncBodies(world, specs)
    settle(world)
    expect(world.bodies.every((b) => b.blur === 0)).toBe(true)
    expect(isSettled(world)).toBe(true)
  })
})
