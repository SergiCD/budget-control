# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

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
