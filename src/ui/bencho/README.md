# Vendored Bencho blocks

Interactive React blocks copied from [Bencho](https://bencho.dev) by Lorenzo Cabra,
MIT licensed (see `LICENSE` in this folder). Source: `github.com/cabralorenzo/bencho`
at commit `2702ce8`.

The files are kept **byte-for-byte as published** so they can be diffed against
upstream and updated. They read Bencho's custom properties, which
`src/styles/bencho-tokens.css` maps onto our design tokens — that is how they pick
up the app's palette and type without being edited.

When a block is wired into a real screen, the feature wraps it (or forks it into
`src/features/…` with a note at the top saying what changed and why). Nothing in
the app should import a block's demo content directly.

| Block | Upstream | Planned use |
| --- | --- | --- |
| `glass-bubble` | Glass bubble | Basis for the multi-bubble lens shader in `features/bubbles` |
| `rolling-counter` | Rolling counter | Header total rolling between *Ahora* and *Ideal* |
| `liq-toggle` | Liquid toggle | The *Ahora / Ideal* switch |
| `dock` | Magnifying dock | Bottom navigation |
| `stacked-bars` | Stacked bars | Daily spend in a category's detail |
| `context-meter` | Context meter | How the monthly budget splits across categories |
| `slide-confirm` | Slide to confirm | Cancelling a subscription |
| `toast-stack` | Toast stack | Confirmation of saved, undone and cancelled actions |
