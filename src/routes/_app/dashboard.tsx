import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, Badge, Button, Card, Field, formatDate, serverError } from '#/components/ui'
import { createProject, listProjects } from '#/server/projects'

export const Route = createFileRoute('/_app/dashboard')({
  loader: async ({ context }) => ({
    // Projects only exist for approved accounts
    projects: context.user.status === 'approved' ? await listProjects() : [],
  }),
  component: DashboardPage,
})

function DashboardPage() {
  const { user } = Route.useRouteContext()
  const { projects } = Route.useLoaderData()

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Hi {user.name}</h1>
      <p className="mt-2 text-muted">{user.organization}</p>

      {user.status !== 'approved' && (
        <Card className="mt-8">
          <h2 className="text-lg font-semibold">Account status</h2>
          <div className="mt-4">
            {user.status === 'pending' ? (
              <Alert kind="info">
                <strong>Waiting for approval.</strong> Finkhoz is reviewing your account. We'll email you
                when it is approved. Then you can create projects, API keys and add your server IPs here.
              </Alert>
            ) : (
              <Alert kind="error">
                <strong>No API access.</strong> Your account is {user.status}. Please contact Finkhoz if
                you think this is a mistake.
              </Alert>
            )}
          </div>
        </Card>
      )}

      {user.status === 'approved' && (
        <>
          <div className="mt-8 flex items-center gap-3">
            <h2 className="text-xl font-semibold">Projects</h2>
            <Badge tone="green">Account approved</Badge>
          </div>
          <p className="mt-1 text-sm text-muted">
            One project per app you build. Each project has its own API keys and approved IP addresses.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {projects.map((p) => (
              <Link
                key={p.id}
                to="/projects/$projectId"
                params={{ projectId: p.id }}
                className="block rounded-xl border border-line bg-white p-5 shadow-sm transition hover:border-brand/50 hover:shadow"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{p.name}</h3>
                  <span className="text-xs text-muted">{formatDate(p.createdAt)}</span>
                </div>
                {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone={p.activeKeys ? 'green' : 'grey'}>
                    {p.activeKeys} active {p.activeKeys === 1 ? 'key' : 'keys'}
                  </Badge>
                  <Badge tone={p.approvedIps ? 'green' : 'grey'}>{p.approvedIps} approved IPs</Badge>
                  {p.pendingIps > 0 && <Badge tone="amber">{p.pendingIps} waiting for approval</Badge>}
                </div>
              </Link>
            ))}
            <NewProjectCard />
          </div>
        </>
      )}
    </>
  )
}

function NewProjectCard() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      const { id } = await createProject({
        data: {
          name: String(form.get('name')),
          description: String(form.get('description') || '') || undefined,
        },
      })
      await navigate({ to: '/projects/$projectId', params: { projectId: id } })
    } catch (err) {
      setError(serverError(err))
      setBusy(false)
    }
  }

  return (
    <form
      method="post"
      onSubmit={onSubmit}
      className="space-y-3 rounded-xl border border-dashed border-line bg-white/60 p-5"
    >
      <h3 className="font-semibold">New project</h3>
      {error && <Alert kind="error">{error}</Alert>}
      <Field label="Name" name="name" required maxLength={80} placeholder="e.g. Mobile app" />
      <Field label="Description (optional)" name="description" maxLength={300} />
      <Button type="submit" disabled={busy}>
        {busy ? 'Creating…' : 'Create project'}
      </Button>
    </form>
  )
}
