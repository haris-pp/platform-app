import { Link, Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { Button, Logo } from '#/components/ui'
import { getCurrentUser } from '#/server/session'

// Layout for every page that needs a login: header + the page below it.
export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: AppLayout,
})

function AppLayout() {
  const { user } = Route.useRouteContext()
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/dashboard" aria-label="Dashboard">
            <Logo />
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <a href="https://docs.finkhoz.com/platform" className="hidden text-muted hover:text-ink sm:inline">
              Docs
            </a>
            <span className="hidden text-muted md:inline">
              {user.email} · {user.organization}
            </span>
            {/* A plain form post, so logging out works even before the page's JavaScript loads */}
            <form method="post" action="/api/logout">
              <Button type="submit" variant="secondary" className="py-1.5 text-sm">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  )
}
