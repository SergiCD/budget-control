# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Expenses can be edited and deleted from **Movimientos**: tapping one opens
  the same sheet with its data. Typing starts a new amount, Backspace corrects
  the saved one, and deleting asks first.
- **Añadir** on home opens a sheet for a new expense: the amount typed on a
  large keypad (or the keyboard), a row of small category bubbles, today,
  yesterday or another day, and where, optionally. Mistakes are shown in
  place; once saved, the sheet slides away and the category's bubble grows.
- On screens 1200 px and wider, the empty sides explain the app: what it is,
  with links to the code and the portfolio, and how it is built.
- Ready to publish on Vercel: every route falls back to the app, so reloading
  `/calendario` works; a share image and Open Graph tags; `/lab` only exists
  in development.
- Rules for a new expense (`validateExpenseDraft`): amount, date, category,
  merchant and note checked together, with one error code per field.
- `isValidISODate` rejects impossible days such as 30 February.
- Saving expenses (`addExpense`, `updateExpense`, `deleteExpense`): checked with
  the same rules as the add sheet, editing replaces the whole expense, and
  editing one deleted elsewhere reports `expense.notFound` instead of creating
  it again.
- Team workflow: `CONTRIBUTING.md`, a pull request template, `CODEOWNERS` and a
  CI workflow that runs types, lint, formatting, tests and the build on every PR.
  `main` requires a pull request, green CI and resolved review conversations;
  a review is requested on every PR, but approval is optional.
- oxlint and Prettier (`npm run lint`, `npm run format`, `npm run check`).

### Changed

- The bubble behind the current tab now travels like jelly: it stretches and
  flattens with its speed, overshoots a little and wobbles back into a circle,
  and its shine fades while it moves. With reduced motion it simply jumps.
- Code tidied to the new lint rules: no refs or impure calls during render,
  native radio inputs for the view switch, a fieldset for the filters.
- `useMonthData` moved to `src/hooks`, where the architecture says data hooks
  live.
- Pull requests are kept small: one feature or fix, about 400 changed lines at
  most, with features split into slices (see `CONTRIBUTING.md`).

### Fixed

- The demo opened empty at the start of a month and stayed on the month it was
  first created. Its expenses now fill the days that have passed, and an
  untouched demo is refreshed when the month changes; data you have changed is
  never replaced.
- Typing "1.500" as an amount was rejected; a dot before groups of three
  digits now reads as a thousands separator.

### Removed

- `hitTest` from the physics module, unused since bubbles became real buttons.

## [0.4.0] — 2026-11-28 · Phase 4: detail screens

### Added

- Tapping a bubble opens its detail. The same bubble glides to the middle and
  grows while the others step back into soft, blurred blobs; going back reverses
  it. Nothing is unmounted on the way: the stage keeps one world across routes.
- A segmented progress ring around the focused bubble, drawing in from twelve
  o'clock, with its figure at the end of the arc: budget used for a category,
  share of all subscriptions for a subscription.
- Category detail: budget, spend and a month-end projection once a week has
  passed; adjust the budget in 10 € steps with a rolling figure; jump to the
  category's movements.
- Subscription detail: since when and how much; cancel with visible progress
  (Cancelando… → Cancelada), then undo, or reactivate one already cancelled.
  A cancelled paid plan keeps working until the day before its next charge.
- Movimientos can be filtered by category (`?categoria=`).
- Tapping anywhere around the focused bubble (including its figure) goes back,
  like the back arrow and Escape.

### Fixed

- A held or focused bubble could be pushed by a large one: its "immovable" mass
  was smaller than a big bubble's r².
- A paint error could freeze the scene for good; the loop now recovers, and
  nothing is painted below one pixel.
- The ring's figure no longer overlaps the ring: its nearest edge sits 14 px
  outside the band at any angle, and the focused bubble is sized so the figure
  stays on screen on a 390 px phone.

## [0.3.0] — 2026-11-28 · Phase 3: home screen

### Added

- Home switches between **Categorías** (this month's spend) and **Suscripciones**
  (what each costs per month), kept in the URL as `?vista=`.
- Subscription bubbles show the brand's real logo (Simple Icons) on a white disc.
- Filter chips under the cluster — over budget and near the limit; renewing this
  week, trials and unused — fade the bubbles that don't match (`?filtro=`).
- A context line under the total picks the most urgent thing: an ending trial,
  a blown budget, an imminent renewal, or what is left for the month.
- The total rolls like an odometer when it changes (technique from Bencho's
  Rolling counter).
- Glass tab bar with first versions of **Calendario** (next 30 days of charges
  and trial ends) and **Movimientos** (this month's expenses by day).

### Changed

- Switching views no longer makes the bubbles bounce hard: new ones grow in
  from nothing in a ripple, old ones shrink away without pushing, and speed
  from overlap correction is capped.

### Notes

- "Añadir" (phase 5) and the Ahora / Ideal switch (phase 6) are left out until
  they work, rather than shown disabled.

## [0.2.0] — 2026-11-28 · Phase 2: bubble scene

### Added

- Liquid-glass bubble scene: one WebGL lens shader for every bubble, adapted
  from Bencho's Glass bubble, with a Canvas 2D fallback when WebGL is missing.
- 2D physics: bubbles pack around the centre, make room when one grows, follow
  the finger when dragged and stretch along their motion.
- Home shows this month's spending per category as bubbles; tapping one (or
  focusing it and pressing Enter) shows its budget in the header.
- Each bubble is a real button for keyboard and screen readers.
- The demo month now includes subscription charges already taken.

### Changed

- Category glyphs come from the `lucide` package.

## [0.1.0] — 2026-11-28 · Phase 1: foundations

### Added

- Vite + React 19 + TypeScript project with TanStack Router and Tailwind v4.
- Design tokens: neutral palette, a single red accent and a vivid category set.
- Domain layer: money parsing and formatting in cents, calendar-date helpers,
  Zod schemas for categories, expenses and subscriptions, recurrence and
  monthly spending maths — covered by unit tests.
- Local-first storage with Dexie and a demo month generated relative to today.
- `/lab`: the vendored Bencho blocks rendered with the app's tokens.
- Art-direction board and liquid-glass bubble prototype in `design/`.
