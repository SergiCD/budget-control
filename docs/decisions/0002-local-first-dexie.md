# 0002 · Local-first storage with Dexie

**Context.** Spending data is personal. The portfolio build must work for any
visitor without sign-up, and the app should keep working offline once installed.

**Decision.** IndexedDB through Dexie, with `useLiveQuery` for reactive reads.
A demo month is seeded on first visit. Cloud sync (Supabase) is a later phase.

**Consequences.** No accounts, no backend, nothing to leak. Data stays on one
device until sync lands, so export/import JSON ships before it. Dexie's
versioned schema gives us real migrations from the first release.
