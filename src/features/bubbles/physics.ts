/**
 * A small 2D physics world for the bubble cluster.
 *
 * There is no gravity: every body is pulled toward the cluster's centre, overlaps
 * are pushed apart in proportion to mass, and a grabbed body follows the pointer
 * on a spring. That is all the scene needs, so a full engine (and its WASM
 * download) would be dead weight — see docs/bubble-scene.md.
 *
 * Units are CSS pixels and frames: `dt` is measured in sixtieths of a second, and
 * damping is raised to the power of `dt` so a dropped frame loses the same energy
 * as the two it replaced.
 */

export type Body = {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  /** Current radius; eases toward `targetR` so size changes push neighbours smoothly. */
  r: number
  targetR: number
  /** On its way out: shrinking to nothing, colliding with nobody, removed once gone. */
  leaving?: boolean
  /** Frames to wait before growing in, so a new set of bubbles arrives in a ripple. */
  delay?: number
  /** 0 = clear glass, 1 = a soft blurred blob in the background. Eases toward `targetBlur`. */
  blur: number
  targetBlur: number
}

export type Rect = { left: number; top: number; right: number; bottom: number }

export type Grab = { id: string; x: number; y: number }

/** One bubble brought forward: it glides to (x, y) and every other bubble steps back. */
export type Focus = { id: string; x: number; y: number }

export type World = {
  bodies: Body[]
  bounds: Rect
  grab: Grab | null
  focus: Focus | null
}

// Tuned by eye against the prototype in design/liquid-study.html.
const ATTRACTION = 0.0016 // pull toward the centre per frame, per pixel of distance
const DAMPING = 0.9 // velocity kept per frame for free bodies
const GRAB_SPRING = 0.22 // how hard a grabbed body chases the pointer
const GRAB_DAMPING = 0.66 // heavier damping while held, so it never orbits the finger
const GROW_RATE = 0.12 // fraction of the remaining radius change applied per frame
const ENTER_STAGGER = 3 // frames between one new bubble starting to grow and the next
const GONE_RADIUS = 0.5 // a leaving body this small is removed
// The overlap solver moves bodies, and position-based velocity turns that into
// speed. Capping free bodies keeps a crowded rearrangement from flinging them;
// a held body is exempt so a drag can still be thrown.
const MAX_SPEED = 6 // px per frame
const FOCUS_SPRING = 0.05 // softer than a grab: the focused bubble glides rather than snaps
const FOCUS_DAMPING = 0.82
const BLUR_RATE = 0.1 // fraction of the remaining blur change applied per frame
const GAP = 3 // breathing room between bubbles, px
const SOLVER_PASSES = 3 // overlap passes per step; more = stiffer packing
// Mass is r², so this must dwarf any real bubble (r = 200 is 4e4): a held or
// focused body shoves others and is never shoved back.
const HELD_MASS = 1e9
const SETTLE_SPEED = 0.02

export function createWorld(bounds: Rect): World {
  return { bodies: [], bounds, grab: null, focus: null }
}

export function centreOf({ left, top, right, bottom }: Rect) {
  return { x: (left + right) / 2, y: (top + bottom) / 2 }
}

/** Advances the world by `dt` frames. Mutates in place: this runs every animation frame. */
export function step(world: World, dt: number): void {
  const { bodies, grab, focus } = world
  const c = centreOf(world.bounds)
  const start = bodies.map((b) => [b.x, b.y] as const)

  for (const b of bodies) {
    if (b.delay && b.delay > 0) b.delay = Math.max(0, b.delay - dt)
    else b.r += (b.targetR - b.r) * Math.min(1, GROW_RATE * dt)
    b.blur += (b.targetBlur - b.blur) * Math.min(1, BLUR_RATE * dt)
    if (Math.abs(b.targetBlur - b.blur) < 0.002) b.blur = b.targetBlur
    if (focus && focus.id === b.id && !(grab && grab.id === b.id)) {
      const k = Math.pow(FOCUS_DAMPING, dt)
      b.vx = (b.vx + (focus.x - b.x) * FOCUS_SPRING * dt) * k
      b.vy = (b.vy + (focus.y - b.y) * FOCUS_SPRING * dt) * k
    } else if (grab && grab.id === b.id) {
      const k = Math.pow(GRAB_DAMPING, dt)
      b.vx = (b.vx + (grab.x - b.x) * GRAB_SPRING * dt) * k
      b.vy = (b.vy + (grab.y - b.y) * GRAB_SPRING * dt) * k
    } else {
      const k = Math.pow(DAMPING, dt)
      b.vx = (b.vx + (c.x - b.x) * ATTRACTION * dt) * k
      b.vy = (b.vy + (c.y - b.y) * ATTRACTION * dt) * k
    }
    b.x += b.vx * dt
    b.y += b.vy * dt
  }

  // Held and focused bodies push others aside without being pushed themselves.
  const massOf = (b: Body) => ((grab && grab.id === b.id) || (focus && focus.id === b.id) ? HELD_MASS : b.r * b.r)
  for (let pass = 0; pass < SOLVER_PASSES; pass++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]!
        const b = bodies[j]!
        if (a.leaving || b.leaving) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 0.01
        const min = a.r + b.r + GAP
        if (dist >= min) continue
        const nx = dx / dist
        const ny = dy / dist
        const overlap = min - dist
        const ma = massOf(a)
        const mb = massOf(b)
        const shareA = mb / (ma + mb)
        const shareB = ma / (ma + mb)
        a.x -= nx * overlap * shareA
        a.y -= ny * overlap * shareA
        b.x += nx * overlap * shareB
        b.y += ny * overlap * shareB
      }
    }
  }

  const { left, top, right, bottom } = world.bounds
  for (const b of bodies) {
    // A bubble bigger than the box is centred rather than clamped into a negative range.
    b.x = right - left > 2 * b.r ? Math.min(right - b.r, Math.max(left + b.r, b.x)) : (left + right) / 2
    b.y = bottom - top > 2 * b.r ? Math.min(bottom - b.r, Math.max(top + b.r, b.y)) : (top + bottom) / 2
  }

  // Position-based dynamics: velocity is whatever the body actually moved once
  // contacts and walls had their say. Without this the pull toward the centre and
  // the overlap correction fight every frame and a packed cluster never rests.
  bodies.forEach((b, i) => {
    const [x0, y0] = start[i]!
    b.vx = (b.x - x0) / dt
    b.vy = (b.y - y0) / dt
    const speed = Math.hypot(b.vx, b.vy)
    if (speed > MAX_SPEED && !(grab && grab.id === b.id)) {
      b.vx *= MAX_SPEED / speed
      b.vy *= MAX_SPEED / speed
    }
  })

  world.bodies = bodies.filter((b) => !(b.leaving && b.r < GONE_RADIUS))
}

/** True when nothing is moving, growing or held — the render loop can park. */
export function isSettled(world: World): boolean {
  if (world.grab) return false
  return world.bodies.every(
    (b) =>
      !b.leaving &&
      !b.delay &&
      b.blur === b.targetBlur &&
      Math.abs(b.vx) + Math.abs(b.vy) < SETTLE_SPEED &&
      Math.abs(b.targetR - b.r) < 0.05,
  )
}

/**
 * Brings the world in line with a new set of bubbles. Ones that already exist
 * keep their place and ease to their new size; ones that are gone shrink away;
 * new ones start at nothing on a golden-angle spiral around the centre, biggest
 * first, and grow in one after another. Nothing ever appears at full size on
 * top of something else, which is what used to make a view switch explode.
 */
export function syncBodies(world: World, next: readonly { id: string; radius: number }[]): void {
  const wanted = new Map(next.map((n) => [n.id, n.radius]))
  const existing = new Map(world.bodies.filter((b) => !b.leaving).map((b) => [b.id, b]))
  const c = centreOf(world.bounds)
  const fresh = next.filter((n) => !existing.has(n.id)).toSorted((a, b) => b.radius - a.radius)
  const meanR = next.reduce((s, n) => s + n.radius, 0) / Math.max(1, next.length)
  const golden = Math.PI * (3 - Math.sqrt(5))

  for (const b of world.bodies) {
    const r = wanted.get(b.id)
    if (r === undefined) {
      b.leaving = true
      b.targetR = 0
      b.delay = 0
    } else if (!b.leaving) {
      b.targetR = r
    }
  }
  // A body that was leaving and comes back is treated as new, so drop the ghost.
  world.bodies = world.bodies.filter((b) => !(b.leaving && wanted.has(b.id)))

  fresh.forEach((n, i) => {
    const dist = Math.sqrt(i) * meanR * 1.4
    world.bodies.push({
      id: n.id,
      x: c.x + Math.cos(i * golden) * dist,
      y: c.y + Math.sin(i * golden) * dist,
      vx: 0,
      vy: 0,
      r: 0,
      targetR: n.radius,
      delay: i * ENTER_STAGGER,
      blur: blurFor(world, n.id),
      targetBlur: blurFor(world, n.id),
    })
  })
  if (world.grab && !wanted.has(world.grab.id)) world.grab = null
}

const blurFor = (world: World, id: string) => (world.focus && world.focus.id !== id ? 1 : 0)

/** Brings one bubble forward (or, with null, puts everything back). Radii are set by syncBodies. */
export function setFocus(world: World, focus: Focus | null): void {
  world.focus = focus
  for (const b of world.bodies) b.targetBlur = blurFor(world, b.id)
}

/** Runs the world until it settles (or a frame budget runs out). Used for reduced motion and tests. */
export function settle(world: World, maxFrames = 2000): number {
  let frames = 0
  while (frames < maxFrames) {
    step(world, 1)
    frames++
    if (isSettled(world)) break
  }
  return frames
}

/** The body under a point, preferring the smallest when circles touch. */
export function hitTest(world: World, x: number, y: number): Body | null {
  let hit: Body | null = null
  for (const b of world.bodies) {
    if (!b.leaving && Math.hypot(x - b.x, y - b.y) <= b.r && (!hit || b.r < hit.r)) hit = b
  }
  return hit
}
