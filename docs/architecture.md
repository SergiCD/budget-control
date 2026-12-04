# Architecture

## Layers

Dependencies point one way. A layer may import from the ones above it, never
from the ones below.

```
domain     pure functions and types — no React, no IndexedDB, no DOM
  ↑
db         Dexie schema, migrations, seed; reads and writes domain entities
  ↑
hooks      useLiveQuery wrappers that turn tables into reactive data (src/hooks)
  ↑
features   screens' building blocks (bubbles, header, detail, add sheet…)
  ↑
routes     one file per URL; composes features, owns search params
```

`domain` is where the rules live: how money is parsed, when a subscription
next charges, what counts as over budget. Keeping it free of React and storage
means every rule is a plain function with a unit test next to it.

Detail screens reuse the bubble builders in `features/home/views.ts` on
purpose: they must publish exactly the same bubbles as home so the stage can
carry each one across instead of replacing it.

`ui/` sits beside this stack rather than in it: generic components with no
knowledge of expenses or categories. Writes go through `db/actions.ts`, small
transactions that apply a domain function (`cancelSubscription`,
`validateExpenseDraft`, …) to one record.

How a write reports a problem depends on who could have caused it. Something a
person can do — mistype an amount, edit an expense another tab has deleted —
comes back as a result with per-field error codes for the screen to show
(`addExpense`, `updateExpense`). Something only a bug in our own code could
cause throws (`setCategoryBudget` given a fractional budget). Deleting an
expense that is already gone is neither: the person's goal holds, so
`deleteExpense` simply answers `false`.

## Data flow

1. On first load `main.tsx` calls `seedIfEmpty`, so a new visitor sees a full
   demo month instead of an empty screen. Early in a month the demo's month of
   expenses is squeezed into the days that have passed, so it is never empty.
   `refreshStaleDemo` swaps an untouched demo from an earlier month for the
   current one; the first real change (any write in `db/actions.ts`) marks the
   data as the person's own and it is never replaced again. The "untouched
   demo" marker lives in `localStorage`, so it needs no schema change.
2. Screens read with `useLiveQuery`. Dexie re-runs the query whenever a table
   it touched changes, so a write anywhere updates every screen that shows it —
   there is no separate client cache to keep in sync.
3. Derived numbers (totals, budget progress, upcoming charges) are computed
   from those rows by `domain` functions during render. They are cheap at
   personal-finance volumes and never go stale because they are never stored.

## Screen state in the URL

Anything a person would expect a link or the back button to keep lives in the
URL, validated with Zod: on home, `?vista=categorias|suscripciones` and
`?filtro=…`; details at `/categorias/$id` and `/suscripciones/$id`; movements
filtered with `?categoria=`. Transient state — which bubble is selected — stays in the
component.

## Storage

IndexedDB through Dexie. Schema changes are new `version()` calls in
`src/db/database.ts`; a published version is never edited. Amounts are integer
cents and dates are `YYYY-MM-DD` strings in the user's calendar (see
[domain.md](domain.md)).

Sync is deliberately out of scope for now. The plan for phase 9 is Supabase
with row-level security, using the same Zod schemas at the boundary.

## The bubble scene

One canvas, mounted in the root layout and kept alive across routes, draws
every bubble with a 2D liquid-glass shader; screens describe what to show with
`<BubbleArea>`. Details in [bubble-scene.md](bubble-scene.md), choices in
[ADR 0003](decisions/0003-liquid-glass-2d.md) and
[ADR 0005](decisions/0005-own-2d-physics.md).

## Type checking

`tsconfig.core.json` checks `domain` and `db` with `noUncheckedIndexedAccess`
on top of `strict`. The rest of the app uses `strict` only, because the
vendored Bencho blocks are kept byte-for-byte and were not written for the
stricter flag.

## Tooling

| Command                | What it checks                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------- |
| `npm run typecheck`    | TypeScript 7 in strict mode, plus `noUncheckedIndexedAccess` for `domain` and `db` |
| `npm run lint`         | oxlint: correctness, React hooks rules, accessibility, imports                     |
| `npm run format:check` | Prettier, with Tailwind classes sorted                                             |
| `npm test`             | Vitest unit tests                                                                  |
| `npm run check`        | All of the above, the same as CI                                                   |

ESLint with typescript-eslint would be the usual choice, but it does not
support TypeScript 7 yet; oxlint does not depend on the TypeScript API. The
vendored Bencho blocks, the generated route tree and `design/` are excluded
from both lint and formatting.
