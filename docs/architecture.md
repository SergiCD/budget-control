# Architecture

## Layers

Dependencies point one way. A layer may import from the ones above it, never
from the ones below.

```
domain     pure functions and types — no React, no IndexedDB, no DOM
  ↑
db         Dexie schema, migrations, seed; reads and writes domain entities
  ↑
hooks      useLiveQuery wrappers that turn tables into reactive data
  ↑
features   screens' building blocks (bubbles, header, detail, add sheet…)
  ↑
routes     one file per URL; composes features, owns search params
```

`domain` is where the rules live: how money is parsed, when a subscription
next charges, what counts as over budget. Keeping it free of React and storage
means every rule is a plain function with a unit test next to it.

`ui/` sits beside this stack rather than in it: generic components with no
knowledge of expenses or categories.

## Data flow

1. On first load `main.tsx` calls `seedIfEmpty`, so a new visitor sees a full
   demo month instead of an empty screen.
2. Screens read with `useLiveQuery`. Dexie re-runs the query whenever a table
   it touched changes, so a write anywhere updates every screen that shows it —
   there is no separate client cache to keep in sync.
3. Derived numbers (totals, budget progress, upcoming charges) are computed
   from those rows by `domain` functions during render. They are cheap at
   personal-finance volumes and never go stale because they are never stored.

## Storage

IndexedDB through Dexie. Schema changes are new `version()` calls in
`src/db/database.ts`; a published version is never edited. Amounts are integer
cents and dates are `YYYY-MM-DD` strings in the user's calendar (see
[domain.md](domain.md)).

Sync is deliberately out of scope for now. The plan for phase 9 is Supabase
with row-level security, using the same Zod schemas at the boundary.

## The bubble scene

Planned for phase 2 and documented in `bubble-scene.md` once it exists. The
short version: one WebGL canvas behind the DOM, a 2D signed-distance lens
shader for the glass (after Bencho's Glass bubble), and 2D rigid-body physics.
The canvas stays mounted across routes so a bubble can travel from the cluster
into a detail screen without being torn down. See
[ADR 0003](decisions/0003-liquid-glass-2d.md).

## Type checking

`tsconfig.core.json` checks `domain` and `db` with `noUncheckedIndexedAccess`
on top of `strict`. The rest of the app uses `strict` only, because the
vendored Bencho blocks are kept byte-for-byte and were not written for the
stricter flag.
