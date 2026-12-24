# Budget Control

**Live:** [budget-control-cheli.vercel.app](https://budget-control-cheli.vercel.app)

![The home screen: this month's spend and a cluster of glass bubbles, one per category](design/screenshot.jpg)

A mobile-first expense and subscription tracker where every category is a
liquid-glass bubble: the more you spend on something, the bigger and heavier
its bubble, and the whole cluster settles under real 2D physics.

It is a portfolio piece first, but it is built to be used day to day: data
lives on your device, nothing needs an account, and it will install as a PWA.

> **Status:** phase 5 of 8, in progress. You can browse the month by category
> or subscription, open any bubble's detail, adjust budgets, cancel
> subscriptions, and add, edit and delete expenses. Insights, the month
> calendar, settings and installing it as an app come next.
> See [CHANGELOG.md](CHANGELOG.md).

## Stack

|                    |                                                                  |
| ------------------ | ---------------------------------------------------------------- |
| App                | Vite, React 19, TypeScript (strict)                              |
| Routing            | TanStack Router, file-based (`src/routes`)                       |
| Data               | Dexie over IndexedDB, Zod schemas                                |
| Styling            | Tailwind CSS v4 with design tokens in `src/styles/tokens.css`    |
| Motion & UI blocks | framer-motion, plus vendored [Bencho](https://bencho.dev) blocks |
| Tests              | Vitest                                                           |

## Getting started

Requires Node 22 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. The first visit seeds a demo month so the app
never starts empty; `/lab` shows the UI blocks on their own (development only).

| Script              | What it does                                   |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Dev server with hot reload                     |
| `npm run build`     | Type-check, then production build into `dist/` |
| `npm run preview`   | Serve the production build                     |
| `npm test`          | Run the unit tests once                        |
| `npm run typecheck` | Type-check only                                |

## Project layout

```
src/domain   pure TypeScript: money, dates, schemas, recurrence, spending
src/db       Dexie database, migrations and the demo seed
src/routes   one file per screen (TanStack Router)
src/hooks    live data hooks shared by screens
src/features screen building blocks; features/bubbles is the glass scene
src/ui       shared UI; ui/bencho holds the vendored blocks, untouched
src/styles   design tokens and global CSS
design/      art-direction boards and prototypes (static HTML)
docs/        architecture notes and decision records
```

More detail in [docs/](docs/README.md). To contribute, read
[CONTRIBUTING.md](CONTRIBUTING.md) first.

## Credits

- Interface blocks and the glass lens technique: [Bencho](https://bencho.dev)
  by Lorenzo Cabra, MIT. See [THIRD_PARTY.md](THIRD_PARTY.md).
- Icons: [Lucide](https://lucide.dev), ISC. Brand logos: [Simple Icons](https://simpleicons.org), CC0;
  each logo remains a trademark of its owner.
- Visual reference: a subscription-manager concept shared on X; no assets from
  it are included in this repository.

## Licence

[MIT](LICENSE)
