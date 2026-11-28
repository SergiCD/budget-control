import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { focusRadius } from './layout'
import { useBubbles, type BubbleItem } from './store'

type Props = {
  items: BubbleItem[]
  /** Accessible name for the bubbles as a group. */
  label: string
  onSelect?: (id: string) => void
  /** Bring this bubble to the centre of the area and blur the rest. */
  focusId?: string | null
  /** Decoration drawn over the focused bubble (a progress ring), given its radius in px. */
  overlay?: (focus: { radius: number }) => ReactNode
  /**
   * Called when the empty part of the area is tapped. Bubbles sit on a layer
   * above this element, so a tap on a bubble never reaches it; the overlay
   * ignores pointer events, so a tap on the ring or its figure does.
   */
  onBackgroundTap?: () => void
  className?: string
}

const noop = () => {}

/**
 * Marks the part of a screen where the bubble cluster lives. It measures its own
 * box and hands it, with the items, to the persistent <BubbleStage/> in the root
 * layout, which does the drawing.
 */
export function BubbleArea({ items, label, onSelect = noop, focusId = null, overlay, onBackgroundTap, className }: Props) {
  const owner = useId()
  const ref = useRef<HTMLDivElement>(null)
  const show = useBubbles((s) => s.show)
  const hide = useBubbles((s) => s.hide)
  const [size, setSize] = useState({ width: 0, height: 0 })
  // Keep the latest props in a ref so the resize observer never publishes stale ones.
  const latest = useRef({ items, onSelect, focusId, label })
  latest.current = { items, onSelect, focusId, label }

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const publish = () => {
      const r = el.getBoundingClientRect()
      setSize((s) => (s.width === r.width && s.height === r.height ? s : { width: r.width, height: r.height }))
      show({
        owner,
        ...latest.current,
        area: { left: r.left, top: r.top, right: r.right, bottom: r.bottom },
      })
    }
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(el)
    window.addEventListener('resize', publish)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', publish)
    }
  }, [owner, show, items, onSelect, focusId, label])

  useEffect(() => () => hide(owner), [hide, owner])

  return (
    // Not focusable on purpose: the same action is on the back button and Escape.
    <div ref={ref} className={`relative ${className ?? ''}`} aria-hidden="true" onClick={onBackgroundTap}>
      {overlay && focusId && size.width > 0 && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          {overlay({ radius: focusRadius(size.width, size.height) })}
        </div>
      )}
    </div>
  )
}
