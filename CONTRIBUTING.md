# Contributing

Thanks for helping. This file is the agreement on how code gets into `main`:
read it once before your first pull request.

## Setup

Node 22 or newer.

```bash
npm install
npm run dev     # http://localhost:5173
npm run check   # types, lint, formatting and tests — what CI runs
```

`/lab` shows the vendored UI blocks on their own. The app seeds a demo month on
first load; to start over, delete the `budget-control` database in your
browser's dev tools (Application → IndexedDB).

## How work flows

1. **Branch from `main`.** Name it by intent: `feat/add-expense`,
   `fix/ring-label`, `docs/domain-rules`, `chore/ci`.
2. **Commit in small, readable steps** using
   [Conventional Commits](https://www.conventionalcommits.org): `feat`,
   `fix`, `refactor`, `docs`, `test`, `style`, `chore`, with an optional scope
   (`feat(bubbles): …`). The subject says what changes; the body says why when
   that is not obvious. A reviewer should be able to read the history like a
   story.
3. **Open a small pull request** with the template filled in: one feature
   or fix, around **400 changed lines at most**, not counting the lockfile,
   generated files or a formatting-only commit. If a PR needs an "and" in its
   title, it is probably two. See [Keeping pull requests small](#keeping-pull-requests-small).
4. **CI must pass and open review comments must be resolved** before
   merging. A review from @yolanda-moreno is requested automatically; an
   approval is welcome but not required, so work is never blocked waiting
   for one. `main` is protected: nobody pushes to it directly, including
   admins.
5. **Merge with a merge commit** and delete the branch. The branch's commits
   stay readable in history.

### Keeping pull requests small

Nobody reviews 2,000 lines well. Before starting a feature, split it into
slices that each stand on their own and can be read in one sitting:

1. **Rules first**: the domain functions and their tests (`src/domain`).
2. **Data**: schema changes, actions and hooks (`src/db`, `src/hooks`).
3. **One screen or component at a time** (`src/features`, `src/routes`).
4. **Polish**: copy, motion, accessibility details.

Each slice branches from `main` once the previous one is merged. If a slice
truly needs unmerged work, branch from that branch and say so at the top of
the PR ("Depends on #12"). When a PR grows past the limit while you work, stop
and split it rather than asking the reviewer to cope.

Formatting-only commits go in their own commit and are listed in
`.git-blame-ignore-revs`. Run `git config blame.ignoreRevsFile .git-blame-ignore-revs`
once so `git blame` skips them.

## Reviewing

Reviews are advisory: they are there to catch problems and share context, not
to gate every change. A comment still carries weight, because a PR cannot be
merged while a review conversation is unresolved. Resolve it by fixing the
point or by replying with the reason it stays.

Look for, in this order:

1. **Does it do what the PR says**, and is the behaviour right at 390 px?
2. **Does it respect the layers** (`domain → db → hooks → features → routes`,
   see [architecture](docs/architecture.md))? Rules belong in `domain` with a
   test, not in a component.
3. **Would you understand it in six months?** Names, comments that explain
   _why_, and docs updated in the same PR.
4. **Accessibility**: keyboard reachable, labelled, works with reduced motion.

Suggest, don't rewrite: comment with the problem and, if you have one, the
alternative. Approve once what is left is a matter of taste.

## Code conventions

**Language.** Everything a user reads is Spanish. Code, comments, commit
messages and docs are English.

**Money and dates.** Amounts are integer cents (`Cents`), never floats; format
with `formatEUR`. Dates are `YYYY-MM-DD` strings (`ISODate`) in the user's
calendar; use the helpers in `domain/dates.ts`, never `Date` arithmetic in a
component. See [domain.md](docs/domain.md).

**Where code goes.**

| If it…                                        | it goes in                                              |
| --------------------------------------------- | ------------------------------------------------------- |
| decides something about money, dates or rules | `src/domain`, with a test next to it                    |
| reads or writes IndexedDB                     | `src/db` (`actions.ts` for writes)                      |
| turns tables into live data for screens       | `src/hooks`                                             |
| is a piece of one screen                      | `src/features/<screen>`                                 |
| is generic UI with no knowledge of expenses   | `src/ui`                                                |
| is a URL                                      | `src/routes`, thin: compose features, own search params |

**React.** No refs read or written during render, no `new Date()` or other
impure calls in render (the linter enforces both). State that a link or the
back button should keep lives in the URL, validated with Zod.

**Comments.** Explain _why_, not _what_: a tuned constant, a browser quirk, a
non-obvious ordering. Public functions in `domain`, `db` and `ui` get a TSDoc
line saying what they do and their units. No commented-out code, no
decorative banners.

**Styling.** Tailwind with the tokens in `src/styles/tokens.css`. No raw hex
values in components except where canvas or WebGL needs them
(`src/ui/categories.ts` mirrors the category tokens for that).

**Vendored code.** `src/ui/bencho/` is copied byte-for-byte from upstream and
excluded from lint and formatting. Never edit it; to change a block, fork it
into its feature with a note at the top saying what changed. See
[ADR 0004](docs/decisions/0004-vendor-bencho-blocks.md).

**Decisions.** A choice that shapes the codebase (a library, a pattern, a
trade-off) gets a short record in `docs/decisions/`. Never edit an accepted one;
supersede it with a new record.

## Definition of done

- `npm run check` passes locally and in CI.
- Behaviour checked in a browser at 390 px, and at desktop width if layout
  changed.
- New rules have tests; bug fixes have a test that failed before the fix when
  practical.
- `CHANGELOG.md`, the relevant doc in `docs/` and code comments are updated in
  the same PR.
