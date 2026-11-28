# 0005 · A small physics module instead of Rapier

**Context.** The plan named Rapier for the bubbles. With the scene now 2D
([0003](0003-liquid-glass-2d.md)), what it needs is narrow: circles, no gravity,
a pull to the centre, no overlaps, one dragged body. Rapier's 2D build is a WASM
download of several hundred kilobytes for that.

**Decision.** A ~150-line module (`features/bubbles/physics.ts`) with
position-based velocities, covered by unit tests for settling, containment,
growth and dragging.

**Consequences.** No WASM, no async engine start-up, and behaviour we can read
and tune in one file. If the scene ever needs joints, many more bodies or
continuous collision, Rapier remains the upgrade path; `World` and `Body` are
small enough to adapt.
