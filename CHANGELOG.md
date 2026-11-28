# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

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
