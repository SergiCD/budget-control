import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { BubbleVisual } from './sprites'
import { fitRadii, focusRadius } from './layout'
import { centreOf, createWorld, isSettled, setFocus, settle, step, syncBodies, type World } from './physics'
import { FlatRenderer, LensRenderer, type BubbleRenderer } from './renderer'
import { useBubbles } from './store'

const TAP_SLOP = 6 // px a pointer may wander and still count as a tap
const TAP_TIME = 350 // ms

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const pointer = (e: React.PointerEvent) => ({ x: e.clientX, y: e.clientY })

/**
 * The one canvas that draws every bubble, mounted once in the root layout and
 * kept alive across routes. Screens describe what to show through <BubbleArea/>.
 *
 * Above the canvas sits a layer of real buttons, one per bubble, moved every
 * frame to match the physics. They give the bubbles keyboard focus, a screen
 * reader name and pointer handling, without the canvas knowing about any of it.
 */
export function BubbleStage() {
  const scene = useBubbles((s) => s.scene)
  const items = useMemo(() => scene?.items ?? [], [scene])
  const area = scene?.area ?? null
  const onSelect = scene?.onSelect
  const focusId = scene?.focusId ?? null

  const host = useRef<HTMLDivElement>(null)
  const buttons = useRef(new Map<string, HTMLButtonElement>())
  const world = useRef<World>(createWorld({ left: 0, top: 0, right: 0, bottom: 0 }))
  const renderer = useRef<BubbleRenderer | null>(null)
  const raf = useRef(0)
  const still = useRef(false)
  const press = useRef<{ id: string; x: number; y: number; t: number; moved: boolean } | null>(null)

  // Visuals outlive their items: a bubble that leaves the screen keeps its disc
  // while it shrinks away. Entries are dropped once the body is gone.
  // Updated in a layout effect, so it is in place before the data effect below
  // syncs the bodies and before the next frame paints.
  const visuals = useRef(new Map<string, BubbleVisual>())
  const current = useRef(new Set<string>())
  useLayoutEffect(() => {
    current.current = new Set(items.map((i) => i.visual.id))
    for (const i of items) visuals.current.set(i.visual.id, i.visual)
  }, [items])

  const draw = () => {
    const w = world.current
    if (visuals.current.size > current.current.size) {
      const alive = new Set(w.bodies.map((b) => b.id))
      for (const id of visuals.current.keys())
        if (!alive.has(id) && !current.current.has(id)) visuals.current.delete(id)
    }
    renderer.current?.render({ bodies: w.bodies, visuals: visuals.current, still: still.current })
    for (const b of w.bodies) {
      const el = buttons.current.get(b.id)
      if (el) el.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`
      if (el) el.style.width = el.style.height = `${b.r * 2}px`
    }
  }

  // Frames, not milliseconds; the loop parks itself once everything has settled.
  const run = () => {
    if (raf.current) return
    let prev = 0
    const tick = (t: number) => {
      const dt = prev ? Math.min(2.5, (t - prev) / 16.67) : 1
      prev = t
      try {
        step(world.current, dt)
        draw()
      } catch (err) {
        // A bad frame must not wedge the loop: without this, raf keeps a stale id
        // and run() refuses to restart, so the scene freezes for good.
        raf.current = 0
        throw err
      }
      raf.current = isSettled(world.current) ? 0 : requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
  }

  // Renderer: WebGL lens if we can, flat 2D otherwise. Sized to the viewport.
  // Each renderer gets a fresh canvas: once a canvas has handed out a WebGL
  // context it can never give a 2D one, and a disposed context stays lost.
  useEffect(() => {
    still.current = prefersStill()
    const make = () => {
      const c = document.createElement('canvas')
      c.className = 'h-full w-full'
      host.current!.append(c)
      return c
    }
    let canvas = make()
    try {
      renderer.current = new LensRenderer(canvas)
    } catch {
      canvas.remove()
      canvas = make()
      renderer.current = new FlatRenderer(canvas)
    }
    const resize = () => {
      renderer.current?.resize(window.innerWidth, window.innerHeight, Math.min(2, window.devicePixelRatio || 1))
      draw()
    }
    resize()
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('resize', resize)
      cancelAnimationFrame(raf.current)
      raf.current = 0
      renderer.current?.dispose()
      renderer.current = null
      canvas.remove()
    }
    // Mount once: draw() only reads refs, so this closure never goes stale, and
    // recreating the renderer on every render would throw away the GL context.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [])

  // Data, space or focus changed: resize bodies to fit, then let physics sort it out.
  useEffect(() => {
    const w = world.current
    if (!area) {
      setFocus(w, null)
      syncBodies(w, [])
      run()
      return
    }
    w.bounds = area
    const width = area.right - area.left
    const height = area.bottom - area.top
    const radii = fitRadii(
      items.map((i) => ({ id: i.visual.id, amount: i.amount })),
      width,
      height,
    )
    const focused = focusId && radii.has(focusId) ? focusId : null
    if (focused) radii.set(focused, focusRadius(width, height))
    setFocus(w, focused ? { id: focused, ...centreOf(area) } : null)
    syncBodies(
      w,
      items.filter((i) => radii.has(i.visual.id)).map((i) => ({ id: i.visual.id, radius: radii.get(i.visual.id)! })),
    )
    if (still.current) {
      settle(w)
      draw()
    } else run()
    // run() and draw() only touch refs; the inputs that matter are listed.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [items, area, focusId])

  return (
    <>
      <div ref={host} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" />
      <ul className="pointer-events-none fixed inset-0 z-20 m-0 list-none p-0" aria-label={scene?.label ?? 'Burbujas'}>
        {items.map((item) => {
          const id = item.visual.id
          // On a detail screen the others are scenery, and the focused one is already open.
          if (focusId && id !== focusId) return null
          return (
            <li key={id}>
              <button
                type="button"
                ref={(el) => {
                  if (el) buttons.current.set(item.visual.id, el)
                  else buttons.current.delete(item.visual.id)
                }}
                aria-label={item.label}
                title={item.label}
                className="pointer-events-auto absolute top-0 left-0 touch-none rounded-full outline-offset-4 will-change-transform"
                onPointerDown={(e) => {
                  const p = pointer(e)
                  e.currentTarget.setPointerCapture(e.pointerId)
                  press.current = { id: item.visual.id, ...p, t: performance.now(), moved: false }
                  world.current.grab = { id: item.visual.id, ...p }
                  run()
                }}
                onPointerMove={(e) => {
                  const pr = press.current
                  const grab = world.current.grab
                  if (!pr || !grab) return
                  const p = pointer(e)
                  if (Math.hypot(p.x - pr.x, p.y - pr.y) > TAP_SLOP) pr.moved = true
                  grab.x = p.x
                  grab.y = p.y
                }}
                onPointerUp={() => {
                  const pr = press.current
                  world.current.grab = null
                  press.current = null
                  run()
                  if (pr && !pr.moved && performance.now() - pr.t < TAP_TIME && pr.id !== focusId) onSelect?.(pr.id)
                }}
                onPointerCancel={() => {
                  world.current.grab = null
                  press.current = null
                  run()
                }}
                // Keyboard activation (Enter / Space) arrives as a click with no pointer press.
                onClick={(e) => e.detail === 0 && id !== focusId && onSelect?.(id)}
              />
            </li>
          )
        })}
      </ul>
    </>
  )
}
