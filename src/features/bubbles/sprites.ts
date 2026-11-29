import type { IconNode } from 'lucide'

/** What sits on the disc: a Lucide line glyph, or a filled brand logo (Simple Icons, 24×24). */
export type BubbleMark = { kind: 'glyph'; icon: IconNode } | { kind: 'brand'; path: string }

export type BubbleVisual = {
  id: string
  /** Category hue for glyphs (fills the disc) or brand colour for logos (fills the mark). Hex. */
  color: string
  mark: BubbleMark
  /** Filtered out: the disc fades back toward the ground while the glass stays. */
  dimmed?: boolean
}

/**
 * Paints a Lucide icon onto a 2D context inside a 24×24 box. Lucide icons are
 * made of a handful of SVG primitives, so translating them to Path2D keeps the
 * drawing synchronous (no image decode) and crisp at any size.
 */
export function drawIcon(
  g: CanvasRenderingContext2D,
  icon: IconNode,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  g.save()
  g.translate(x, y)
  g.scale(size / 24, size / 24)
  g.strokeStyle = color
  g.lineWidth = 2.1
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const [tag, attrs] of icon) {
    const a = attrs as Record<string, string | number | undefined>
    const n = (k: string) => Number(a[k] ?? 0)
    const p = new Path2D()
    switch (tag) {
      case 'path':
        p.addPath(new Path2D(String(a.d)))
        break
      case 'circle':
        p.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2)
        break
      case 'ellipse':
        p.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, Math.PI * 2)
        break
      case 'rect':
        p.roundRect(n('x'), n('y'), n('width'), n('height'), n('rx'))
        break
      case 'line':
        p.moveTo(n('x1'), n('y1'))
        p.lineTo(n('x2'), n('y2'))
        break
      case 'polyline':
      case 'polygon': {
        const pts = String(a.points)
          .trim()
          .split(/[\s,]+/)
          .map(Number)
        pts.forEach((v, i) => i % 2 === 0 && (i === 0 ? p.moveTo(v, pts[i + 1]!) : p.lineTo(v, pts[i + 1]!)))
        if (tag === 'polygon') p.closePath()
        break
      }
    }
    g.stroke(p)
  }
  g.restore()
}

/** Mixes a hex colour toward white. `t` = 0 keeps it, 1 is white. */
export function tint(hex: string, t: number): string {
  const v = parseInt(hex.replace('#', ''), 16)
  const c = [v >> 16, (v >> 8) & 255, v & 255].map((x) => Math.round(x + (255 - x) * t))
  return `rgb(${c.join(',')})`
}

/**
 * The disc that sits under each lens. Categories get a vivid radial fill with a
 * white glyph; brands get a white disc with their logo in its own colour, as the
 * reference does. The lens magnifies by ~1.12, so 0.72 of the radius reads as
 * ~0.8 on screen and leaves a clear glass rim around it.
 */
export function paintDisc(visual: BubbleVisual, radiusPx: number): HTMLCanvasElement {
  const disc = radiusPx * 0.72
  const size = Math.ceil(disc * 2) + 4
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const g = c.getContext('2d')!
  const m = size / 2
  const brand = visual.mark.kind === 'brand'
  const fill = g.createRadialGradient(m - disc * 0.3, m - disc * 0.35, disc * 0.1, m, m, disc)
  fill.addColorStop(0, brand ? '#ffffff' : tint(visual.color, 0.28))
  fill.addColorStop(1, brand ? '#eef2f5' : visual.color)
  g.fillStyle = fill
  g.beginPath()
  g.arc(m, m, disc, 0, Math.PI * 2)
  g.fill()

  if (visual.mark.kind === 'glyph') {
    const glyph = disc * 0.92
    drawIcon(g, visual.mark.icon, m - glyph / 2, m - glyph / 2, glyph, '#fff')
  } else {
    const logo = disc * 0.95
    g.save()
    g.translate(m - logo / 2, m - logo / 2)
    g.scale(logo / 24, logo / 24)
    g.fillStyle = visual.color
    g.fill(new Path2D(visual.mark.path))
    g.restore()
  }

  if (visual.dimmed) {
    // Washing toward the ground colour works everywhere; ctx.filter is not universal yet.
    g.globalCompositeOperation = 'source-atop'
    g.fillStyle = 'rgba(226, 232, 238, 0.72)'
    g.fillRect(0, 0, size, size)
  }
  return c
}

/**
 * A bubble out of focus: a soft, pale blob of its colour with no glass, like the
 * background bubbles in the reference. Drawn with a shadow offset from an
 * off-canvas shape, because shadowBlur works in every browser and ctx.filter
 * does not yet.
 */
export function paintBlob(visual: BubbleVisual, radiusPx: number): HTMLCanvasElement {
  const blur = radiusPx * 0.45
  const size = Math.max(1, Math.ceil((radiusPx + blur) * 2))
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const g = c.getContext('2d')!
  const away = size * 4
  g.shadowColor = tint(visual.color, visual.mark.kind === 'brand' ? 0.55 : 0.45)
  g.shadowBlur = blur
  g.shadowOffsetX = away
  g.beginPath()
  g.arc(size / 2 - away, size / 2, radiusPx * 0.78, 0, Math.PI * 2)
  g.fill()
  return c
}

/** Caches one disc and one blob per bubble, redrawn only when size (to the pixel), colour or state changes. */
export class DiscCache {
  private cache = new Map<string, { key: string; canvas: HTMLCanvasElement }>()

  blob(visual: BubbleVisual, radiusPx: number): HTMLCanvasElement {
    const id = `${visual.id}#blob`
    const key = `${Math.round(radiusPx / 4)}|${visual.color}` // blobs are soft; redraw every 4 px is plenty
    const hit = this.cache.get(id)
    if (hit && hit.key === key) return hit.canvas
    const canvas = paintBlob(visual, Math.round(radiusPx))
    this.cache.set(id, { key, canvas })
    return canvas
  }

  get(visual: BubbleVisual, radiusPx: number): HTMLCanvasElement {
    const key = `${Math.round(radiusPx)}|${visual.color}|${visual.mark.kind}|${visual.dimmed ? 1 : 0}`
    const hit = this.cache.get(visual.id)
    if (hit && hit.key === key) return hit.canvas
    const canvas = paintDisc(visual, Math.round(radiusPx))
    this.cache.set(visual.id, { key, canvas })
    return canvas
  }

  prune(ids: Set<string>) {
    for (const id of this.cache.keys()) if (!ids.has(id.replace(/#blob$/, ''))) this.cache.delete(id)
  }
}
