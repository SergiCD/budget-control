# Bubble scene

`src/features/bubbles` draws the spending cluster: one bubble per category,
sized by what was spent, packed by physics and rendered as liquid glass.

## Pieces

| File              | Role                                                                                                                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `layout.ts`       | Amount → radius. Area tracks money (`r ∝ √amount`), the cluster is scaled to cover 30 % of its box, and nothing drops below a 44 px tap target.                                                                                                                    |
| `physics.ts`      | A small 2D world: attraction to the centre, overlap resolution, a spring for the dragged bubble. Pure TypeScript, unit-tested.                                                                                                                                     |
| `sprites.ts`      | Paints the disc under each lens and caches it per size and state: a vivid fill with a white Lucide glyph for categories, a white disc with the brand's own logo for subscriptions. A dimmed disc (filtered out) is washed toward the ground while its glass stays. |
| `renderer.ts`     | `LensRenderer` (WebGL shader) and `FlatRenderer` (Canvas 2D fallback).                                                                                                                                                                                             |
| `store.ts`        | Zustand store: what to draw, where, and who to tell on selection.                                                                                                                                                                                                  |
| `BubbleArea.tsx`  | Placed by a screen to say "the cluster goes here". Measures itself and publishes.                                                                                                                                                                                  |
| `BubbleStage.tsx` | Mounted once in the root layout. Owns the canvas, the loop and the accessible buttons.                                                                                                                                                                             |

## Focus: the detail screens

A detail screen renders the same items as home with `focusId` set. The stage
turns that into `setFocus`: the focused body springs to the centre of the area
on a softer spring than a drag and grows to `focusRadius` (27 % of the short
side, at most 120 px, so the ring and its figure fit beside it on a phone); it counts as immovable, so the others are pushed out into
a loose ring around it. Every other body eases `blur` from 0 to 1.

Blur is drawn, not filtered. A blurred bubble is painted into the scene texture
as a soft blob of its colour (a shadow cast by an off-canvas circle, because
`shadowBlur` works in every browser and `ctx.filter` does not yet), and the
shader receives a per-bubble glass weight of `1 − blur`, so the lens fades out
as the blob fades in. The progress ring is plain SVG laid over the area by
`<BubbleArea overlay>`.

Scenes are owned: each `<BubbleArea>` publishes with its own id and may only
clear its own scene. When you navigate from home to a detail, the detail's area
publishes before home's cleanup runs; without ownership that cleanup would wipe
the new scene.

## Why one persistent stage

The canvas lives in `routes/__root.tsx`, outside any route. Screens only
describe what they want through `<BubbleArea>`. On a detail screen the bubble
you tapped glides to the middle of the page because it is the same body in the
same world — nothing is unmounted and recreated.

## Physics

No gravity. Each frame:

1. Free bodies accelerate toward the centre of the area; the held body chases
   the pointer on a stiffer, more damped spring.
2. Three passes push overlapping pairs apart, split by mass (r²). A held body
   counts as very heavy, so it shoves the others without being shoved.
3. Bodies are clamped inside the area.
4. Velocity is recomputed from how far each body actually moved
   (position-based dynamics). Without this step the pull and the overlap
   correction fight each other and a packed cluster never comes to rest.
   Free bodies are capped at 6 px per frame, so a big rearrangement cannot
   turn solver corrections into a fling; the held body is exempt so a drag can
   still be thrown.

### Arriving and leaving

When the set of bubbles changes (switching between categories and
subscriptions replaces all of them), nothing appears at full size on top of
something else. New bodies start at radius 0 and grow in one after another,
three frames apart; bodies that are no longer wanted shrink to nothing, stop
colliding and are removed once gone. Their disc stays on screen while they
shrink because the stage keeps a visual until its body is removed.

Swapping the demo's seven categories for its seven subscriptions peaked at
30.5 px per frame before this change and 4.2 px after.

Time is measured in frames (`dt` = 1 at 60 fps) and damping is raised to the
power of `dt`, so a dropped frame removes the same energy as the two it
replaces. The loop stops as soon as `isSettled` is true and restarts on any
change or touch, so an idle screen costs nothing.

## The lens

Adapted from Bencho's Glass bubble (MIT). The discs are painted into an
offscreen 2D canvas that becomes a texture; a single full-screen fragment
shader then, for each pixel:

- finds the nearest bubble by signed distance (an ellipse stretched along the
  bubble's velocity, so a flicked bubble elongates),
- magnifies the middle by 1.12 and, near the rim, samples outward along the
  edge normal so colour curves into the edge,
- splits red and blue a hair at the very edge, adds a thin rim light facing
  up-left, a weaker catch on the far side and a soft specular spot,
- darkens the ground under each bubble for a contact shadow.

Tuning lives in comments next to each constant in `renderer.ts`.

## Accessibility and fallbacks

- On a detail screen, the empty part of the area is a back target
  (`onBackgroundTap`): tapping around the bubble, or its figure, goes back.
- A `<button>` per bubble sits above the canvas and is moved every frame to
  match its body. It carries the name and amount ("Hogar, 694 €"), keyboard
  focus and the pointer handlers. A press that moves less than 6 px and lasts
  under 350 ms is a tap; anything else is a drag.
- `prefers-reduced-motion`: the world is settled synchronously before the first
  paint and bubbles do not stretch. Dragging still works because the user
  starts it.
- No WebGL: `FlatRenderer` draws the same discs on white circles with a drop
  shadow. Each renderer gets its own canvas, because a canvas that has handed
  out a WebGL context can never return a 2D one.
