# 0004 · Vendor Bencho blocks unchanged

**Context.** Several interface pieces we need (rolling total, liquid toggle,
dock, slide to confirm, toasts, charts) exist as free, MIT-licensed React
blocks on Bencho. They are distributed as source to copy, not as a package.

**Decision.** Copy them byte-for-byte into `src/ui/bencho/`, recording the
upstream commit. Map their custom properties onto our tokens in
`bencho-tokens.css` instead of editing their CSS. When a screen needs a
different behaviour, fork the block into its feature folder with a note
saying what changed.

**Consequences.** Upstream fixes can be diffed and pulled in. The blocks carry
demo content until each is wired into a screen. They do not meet our stricter
type-check flag, so `domain` and `db` are checked separately (see
[architecture](../architecture.md#type-checking)).
