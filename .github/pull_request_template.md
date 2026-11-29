## What and why

<!-- One or two sentences a reviewer can read before the diff. Link the issue or phase if there is one. -->

## What changes

<!-- The changes a reviewer should know about, grouped by area. Call out anything surprising. -->

-

## How it was tested

<!-- Commands you ran and what you checked by hand, with the screen sizes you used. -->

- [ ] `npm run check` passes (types, lint, formatting, tests)
- [ ] Checked in the browser at 390 px
- [ ] Checked at desktop width, if layout changed

## Not covered

<!-- What you did not or could not verify, so the reviewer knows where to look harder. Write "Nothing" if so. -->

## Checklist

- [ ] One feature or fix, about 400 changed lines or fewer (lockfile, generated files and formatting excluded)
- [ ] Docs, `CHANGELOG.md` and code comments updated in this PR, not in a later one
- [ ] No changes inside `src/ui/bencho/` (vendored code; fork into a feature instead)
- [ ] User-facing text is in Spanish; code, comments and docs in English
