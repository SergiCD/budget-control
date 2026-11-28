import { useEffect, useLayoutEffect, useRef } from 'react'
import { useBubbles, type BubbleItem } from './store'

type Props = {
  items: BubbleItem[]
  onSelect: (id: string) => void
  className?: string
}

/**
 * Marks the part of a screen where the bubble cluster lives. It renders nothing
 * visible itself: it measures its own box and hands it, with the items, to the
 * persistent <BubbleStage/> in the root layout.
 */
export function BubbleArea({ items, onSelect, className }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const show = useBubbles((s) => s.show)
  const hide = useBubbles((s) => s.hide)
  // Keep the latest props in a ref so the resize observer never publishes stale ones.
  const latest = useRef({ items, onSelect })
  latest.current = { items, onSelect }

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const publish = () => {
      const r = el.getBoundingClientRect()
      show(latest.current.items, { left: r.left, top: r.top, right: r.right, bottom: r.bottom }, latest.current.onSelect)
    }
    publish()
    const ro = new ResizeObserver(publish)
    ro.observe(el)
    window.addEventListener('resize', publish)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', publish)
    }
  }, [show, items, onSelect])

  useEffect(() => hide, [hide])

  return <div ref={ref} className={className} aria-hidden="true" />
}
