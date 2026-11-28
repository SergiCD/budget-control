import { create } from 'zustand'
import type { Rect } from './physics'
import type { BubbleVisual } from './sprites'

export type BubbleItem = {
  visual: BubbleVisual
  /** Drives the size; any positive number in the same unit across items (we use cents). */
  amount: number
  /** Spoken by screen readers and shown in the hover tooltip, e.g. "Hogar, 620 €". */
  label: string
}

type BubbleState = {
  items: BubbleItem[]
  /** Where the cluster may live, in viewport pixels. Null when no screen shows bubbles. */
  area: Rect | null
  onSelect: ((id: string) => void) | null
  show: (items: BubbleItem[], area: Rect, onSelect: (id: string) => void) => void
  hide: () => void
}

/** The bridge between screens (which know the data) and the one persistent scene (which draws it). */
export const useBubbles = create<BubbleState>((set) => ({
  items: [],
  area: null,
  onSelect: null,
  show: (items, area, onSelect) => set({ items, area, onSelect }),
  hide: () => set({ items: [], area: null, onSelect: null }),
}))
