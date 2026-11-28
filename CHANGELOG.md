# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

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
