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

export type Scene = {
  /** Which <BubbleArea> published this, so a screen that is leaving cannot clear its successor. */
  owner: string
  items: BubbleItem[]
  /** Where the cluster may live, in viewport pixels. */
  area: Rect
  onSelect: (id: string) => void
  /** The bubble brought forward on a detail screen, if any. */
  focusId: string | null
  /** Accessible name for the list of bubbles, e.g. "Gasto por categoría". */
  label: string
}

type BubbleState = {
  scene: Scene | null
  show: (scene: Scene) => void
  hide: (owner: string) => void
}

const sameRect = (a: Rect, b: Rect) =>
  a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom

/** The bridge between screens (which know the data) and the one persistent stage (which draws it). */
export const useBubbles = create<BubbleState>((set) => ({
  scene: null,
  // A resize observer republishes often with the same box. Keeping the previous
  // area object when nothing moved lets the stage depend on `area` directly.
  show: (scene) =>
    set((s) => ({ scene: s.scene && sameRect(s.scene.area, scene.area) ? { ...scene, area: s.scene.area } : scene })),
  // Navigating from one screen to another mounts the new area before the old
  // one's cleanup runs, so only the current owner may clear the scene.
  hide: (owner) => set((s) => (s.scene?.owner === owner ? { scene: null } : s)),
}))
