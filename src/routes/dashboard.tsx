import { createFileRoute, redirect } from '@tanstack/react-router'

import { Alert, Button, Card, Logo } from '#/components/ui'
import { getCurrentUser } from '#/server/session'

export const Route = createFileRoute('/dashboard')({
  // Only for logged-in developers.
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: DashboardPage,
})

function DashboardPage() {
  const { user } = Route.useRouteContext()
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Logo />
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-muted sm:inline">
              {user.email} · {user.organization}
            </span>
            <form method="post" action="/api/logout">
              <Button type="submit" variant="secondary" className="py-1.5 text-sm">
                Log out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight">Hi {user.name}</h1>
        <p className="mt-2 text-muted">{user.organization}</p>

        <Card className="mt-8">
          <h2 className="text-lg font-semibold">Account status</h2>
          <div className="mt-4">
            {user.status === 'pending' && (
              <Alert kind="info">
                <strong>Waiting for approval.</strong> Finkhoz is reviewing your account. Once it is
                approved you can create projects, API keys and approved IP addresses here.
              </Alert>
            )}
            {user.status === 'approved' && (
              <Alert kind="success">
                <strong>Approved.</strong> Your account has API access. Projects and API keys will
                appear here.
              </Alert>
            )}
            {(user.status === 'rejected' || user.status === 'disabled') && (
              <Alert kind="error">
                <strong>No API access.</strong> Your account is {user.status}. Please contact Finkhoz
                if you think this is a mistake.
              </Alert>
            )}
          </div>
        </Card>
      </main>
    </div>
  )
}
