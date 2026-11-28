# 0003 · 2D liquid-glass shader instead of 3D spheres

**Context.** The first plan used React Three Fiber with transmissive spheres and
Rapier 3D. Prototypes showed two problems: on a pale ground there is little to
refract, so the glass reads as grey plastic, and refraction blurred the icons
inside. Bencho's Glass bubble — a 2D signed-distance lens over a texture —
looked closer to Apple's liquid glass and kept the icons sharp.

**Decision.** Draw the bubbles with one fragment shader: a vivid disc and glyph
painted underneath, each bubble a lens that magnifies its middle, bends its rim
outward and splits colour a hair at the edge, stretching along its velocity.
Physics stays 2D. `design/liquid-study.html` is the reference prototype.

**Consequences.** One full-screen draw call instead of a 3D scene; three.js and
R3F are no longer dependencies. Text and icons stay crisp. We lose true 3D
lighting, which the lens rim and a soft specular catch approximate. The
original 3D board (`design/direction.html`) is kept as a record.
