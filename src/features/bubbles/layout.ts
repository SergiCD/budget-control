/**
 * Turns amounts into bubble radii that fit the space available.
 *
 * Area is what the eye compares, so radius grows with the square root of the
 * amount. The whole cluster is then scaled to cover a fixed share of the box,
 * which keeps it the same visual weight on a phone and on a desktop. A minimum
 * radius keeps small spends tappable (44 px target, Apple HIG).
 */

export type Sized = { id: string; amount: number }

export const MIN_RADIUS = 22
/** Share of the box the bubbles' combined area should cover; the rest is gaps and air. */
export const FILL = 0.3

export function fitRadii(items: readonly Sized[], width: number, height: number, fill = FILL): Map<string, number> {
  const radii = new Map<string, number>()
  const positive = items.filter((i) => i.amount > 0)
  if (positive.length === 0 || width <= 0 || height <= 0) return radii

  const target = fill * width * height
  const roots = positive.map((i) => Math.sqrt(i.amount))
  const sumSq = roots.reduce((s, r) => s + r * r, 0)
  let scale = Math.sqrt(target / (Math.PI * sumSq))
  // The biggest bubble must fit the short side with room to spare.
  const maxR = Math.min(width, height) * 0.3
  scale = Math.min(scale, maxR / Math.max(...roots))

  positive.forEach((item, i) => radii.set(item.id, Math.max(MIN_RADIUS, roots[i]! * scale)))
  return radii
}

/**
 * Size of a bubble brought into focus. It has to leave room around it for the
 * progress ring (~20 px) and the ring's figure (~70 px at nine o'clock), so on
 * a 390 px phone it stays near 90 px; it never grows past 120 px on a desktop.
 */
export function focusRadius(width: number, height: number): number {
  return Math.min(120, Math.min(width, height) * 0.27)
}
