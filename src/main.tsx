import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { db } from './db/database'
import { refreshStaleDemo, seedIfEmpty } from './db/seed'
import './styles/global.css'

const router = createRouter({ routeTree, defaultPreload: 'intent' })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// First visit gets the demo month so the portfolio build never opens empty,
// and an untouched demo from an earlier month is swapped for this month's.
await refreshStaleDemo(db)
await seedIfEmpty(db)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
