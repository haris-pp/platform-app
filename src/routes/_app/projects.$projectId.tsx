import { Link, createFileRoute, notFound, redirect, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, Badge, Button, Card, Field, formatDate, serverError } from '#/components/ui'
import type { IpStatus } from '#/db/schema'
import { addIp, createApiKey, deleteProject, getProject, removeIp, revokeApiKey } from '#/server/projects'

export const Route = createFileRoute('/_app/projects/$projectId')({
  beforeLoad: ({ context }) => {
    if (context.user.status !== 'approved') throw redirect({ to: '/dashboard' })
  },
  loader: async ({ params }) => {
    try {
      return await getProject({ data: { projectId: params.projectId } })
    } catch {
      throw notFound()
    }
  },
  notFoundComponent: () => (
    <Card>
      <p>This project does not exist.</p>
      <Link to="/dashboard" className="mt-4 inline-block font-medium text-brand-dark hover:underline">
        Back to dashboard
      </Link>
    </Card>
  ),
  component: ProjectPage,
})

function ProjectPage() {
  const project = Route.useLoaderData()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function onDelete() {
    if (!window.confirm(`Delete "${project.name}"? Its API keys stop working and its IPs are removed.`)) return
    try {
      await deleteProject({ data: { projectId: project.id } })
      await navigate({ to: '/dashboard' })
    } catch (err) {
      setError(serverError(err))
    }
  }

  return (
    <>
      <Link to="/dashboard" className="text-sm text-muted hover:text-ink">
        ← All projects
      </Link>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">{project.name}</h1>
      {project.description && <p className="mt-2 text-muted">{project.description}</p>}

      <ApiKeys projectId={project.id} keys={project.apiKeys} />
      <IpAddresses projectId={project.id} ips={project.ips} />

      <Card className="mt-8 border-red-100">
        <h2 className="text-lg font-semibold">Delete project</h2>
        <p className="mt-1 text-sm text-muted">Its API keys stop working at once and its IPs are removed.</p>
        {error && (
          <div className="mt-3">
            <Alert kind="error">{error}</Alert>
          </div>
        )}
        <Button variant="secondary" onClick={onDelete} className="mt-4 text-red-700">
          Delete project
        </Button>
      </Card>
    </>
  )
}

// ---------------------------------------------------------------- API keys

type KeyRow = { id: string; name: string; prefix: string; createdAt: Date; revokedAt: Date | null }

function ApiKeys({ projectId, keys }: { projectId: string; keys: KeyRow[] }) {
  const router = useRouter()
  const [newKey, setNewKey] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    setBusy(true)
    setError('')
    try {
      const { key } = await createApiKey({ data: { projectId, name: String(form.get('name')) } })
      setNewKey(key)
      setCopied(false)
      formEl.reset()
      await router.invalidate()
    } catch (err) {
      setError(serverError(err))
    }
    setBusy(false)
  }

  async function onRevoke(k: KeyRow) {
    if (!window.confirm(`Revoke "${k.name}"? Apps using it stop working at once. This cannot be undone.`)) return
    try {
      await revokeApiKey({ data: { projectId, keyId: k.id } })
      await router.invalidate()
    } catch (err) {
      setError(serverError(err))
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(newKey)
      setCopied(true)
    } catch {
      // Clipboard not available: select the key so it can be copied with Ctrl+C
      const el = document.getElementById('new-api-key')
      if (el) window.getSelection()?.selectAllChildren(el)
    }
  }

  return (
    <Card className="mt-8">
      <h2 className="text-lg font-semibold">API keys</h2>
      <p className="mt-1 text-sm text-muted">
        Send the key in every request: <code className="rounded bg-canvas px-1">Authorization: Bearer &lt;key&gt;</code>
      </p>

      {newKey && (
        <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4">
          <p className="text-sm font-semibold text-green-900">
            Copy your new key now. For your security it is shown only once.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <code
              id="new-api-key"
              className="min-w-0 flex-1 break-all rounded-md border border-green-200 bg-white px-3 py-2 text-sm"
            >
              {newKey}
            </code>
            <Button type="button" onClick={copy} className="py-2 text-sm">
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setNewKey('')} className="py-2 text-sm">
              Done
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      <form method="post" onSubmit={onCreate} className="mt-5 flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <Field label="Key name" name="name" required maxLength={80} placeholder="e.g. Production server" />
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? 'Creating…' : 'Create API key'}
        </Button>
      </form>

      {keys.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-4 font-medium">Name</th>
                <th className="py-2 pr-4 font-medium">Key</th>
                <th className="py-2 pr-4 font-medium">Created</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {keys.map((k) => (
                <tr key={k.id} className="border-b border-line last:border-0">
                  <td className="py-3 pr-4 font-medium">{k.name}</td>
                  <td className="py-3 pr-4">
                    <code className="text-muted">{k.prefix}…</code>
                  </td>
                  <td className="py-3 pr-4 text-muted">{formatDate(k.createdAt)}</td>
                  <td className="py-3 pr-4">
                    {k.revokedAt ? <Badge tone="grey">Revoked</Badge> : <Badge tone="green">Active</Badge>}
                  </td>
                  <td className="py-3 text-right">
                    {!k.revokedAt && (
                      <button
                        type="button"
                        onClick={() => onRevoke(k)}
                        className="text-sm font-medium text-red-700 hover:underline"
                      >
                        Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------- IP addresses

type IpRow = { id: string; cidr: string; note: string | null; status: IpStatus; createdAt: Date }

const ipBadge: Record<IpStatus, { tone: 'green' | 'amber' | 'red'; label: string }> = {
  approved: { tone: 'green', label: 'Approved' },
  pending: { tone: 'amber', label: 'Waiting for approval' },
  rejected: { tone: 'red', label: 'Rejected' },
}

function IpAddresses({ projectId, ips }: { projectId: string; ips: IpRow[] }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    setBusy(true)
    setError('')
    try {
      await addIp({
        data: { projectId, ip: String(form.get('ip')), note: String(form.get('note') || '') || undefined },
      })
      formEl.reset()
      await router.invalidate()
    } catch (err) {
      setError(serverError(err))
    }
    setBusy(false)
  }

  async function onRemove(ip: IpRow) {
    if (!window.confirm(`Remove ${ip.cidr}? API calls from it will be refused.`)) return
    try {
      await removeIp({ data: { projectId, ipId: ip.id } })
      await router.invalidate()
    } catch (err) {
      setError(serverError(err))
    }
  }

  return (
    <Card className="mt-8">
      <h2 className="text-lg font-semibold">Approved IP addresses</h2>
      <p className="mt-1 text-sm text-muted">
        API calls are accepted only from these addresses. Finkhoz reviews every new IP; it works once it is
        approved.
      </p>

      {error && (
        <div className="mt-4">
          <Alert kind="error">{error}</Alert>
        </div>
      )}

      <form method="post" onSubmit={onAdd} className="mt-5 flex flex-wrap items-end gap-3">
        <div className="min-w-48 flex-1">
          <Field
            label="Server IP address"
            name="ip"
            required
            maxLength={60}
            placeholder="203.0.113.7"
          />
        </div>
        <div className="min-w-48 flex-1">
          <Field label="Note (optional)" name="note" maxLength={120} placeholder="e.g. AWS Mumbai" />
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? 'Adding…' : 'Add IP'}
        </Button>
      </form>
      <p className="mt-2 text-xs text-muted">
        Your server's public IP address. A small range like 203.0.113.0/24 also works.
      </p>

      {ips.length > 0 && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-4 font-medium">IP address</th>
                <th className="py-2 pr-4 font-medium">Note</th>
                <th className="py-2 pr-4 font-medium">Added</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {ips.map((ip) => (
                <tr key={ip.id} className="border-b border-line last:border-0">
                  <td className="py-3 pr-4 font-mono">{ip.cidr}</td>
                  <td className="py-3 pr-4 text-muted">{ip.note}</td>
                  <td className="py-3 pr-4 text-muted">{formatDate(ip.createdAt)}</td>
                  <td className="py-3 pr-4">
                    <Badge tone={ipBadge[ip.status].tone}>{ipBadge[ip.status].label}</Badge>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onRemove(ip)}
                      className="text-sm font-medium text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
