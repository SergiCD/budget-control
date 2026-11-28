import { Outlet, createRootRoute } from '@tanstack/react-router'
import { BubbleStage } from '@/features/bubbles'
import { TabBar } from '@/features/nav/TabBar'

export const Route = createRootRoute({
  component: RootLayout,
})

/** The bubble scene lives here, outside the routes, so it survives navigation. */
function RootLayout() {
  return (
    <>
      <BubbleStage />
      <Outlet />
      <TabBar />
    </>
  )
}
