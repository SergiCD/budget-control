# 0001 · Vite SPA instead of Next.js

**Context.** The app is personal and local-first: no server-rendered pages, no
SEO beyond a landing, no API routes. Most of the work is a WebGL scene and
interaction that only exist on the client.

**Decision.** A Vite single-page app with TanStack Router. Deployed as static
files.

**Consequences.** Fast dev server and HMR, which matters when tuning a shader.
No server code to maintain or pay for. If the app ever needs server rendering
or an API, the routes and domain move over intact; only the shell changes.
