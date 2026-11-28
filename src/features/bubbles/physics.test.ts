import { describe, expect, it } from 'vitest'
import { createWorld, hitTest, isSettled, settle, step, syncBodies, type World } from './physics'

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
    syncBodies(world, specs.map((s) => (s.id === 'fun' ? { ...s, radius: 70 } : s)))
    settle(world)
    expect(world.bodies.find((b) => b.id === 'fun')!.r).toBeCloseTo(70, 0)
    expect(worstOverlap(world)).toBeLessThan(0.5)
  })

  it('keeps positions of existing bubbles and drops removed ones', () => {
    const world = settled()
    const before = { ...world.bodies.find((b) => b.id === 'home')! }
    syncBodies(world, specs.filter((s) => s.id !== 'health'))
    expect(world.bodies).toHaveLength(specs.length - 1)
    const home = world.bodies.find((b) => b.id === 'home')!
    expect([home.x, home.y]).toEqual([before.x, before.y])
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
})
