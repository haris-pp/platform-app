import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, AuthPage, Button, Field, errorMessage } from '#/components/ui'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/reset-password')({
  // Better Auth sends people here with ?token=... (or ?error=INVALID_TOKEN)
  validateSearch: (search: Record<string, unknown>): { token?: string; error?: string } => ({
    token: typeof search.token === 'string' ? search.token : undefined,
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const { token, error: linkError } = Route.useSearch()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!token || linkError) {
    return (
      <AuthPage title="Link expired">
        <div className="space-y-4">
          <Alert kind="error">This reset link is invalid or has expired.</Alert>
          <Link to="/forgot-password" className="block text-center text-sm font-medium text-brand-dark hover:underline">
            Request a new link
          </Link>
        </div>
      </AuthPage>
    )
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const newPassword = String(form.get('password'))
    if (newPassword !== String(form.get('confirm'))) {
      setError('The two passwords are not the same.')
      return
    }
    setBusy(true)
    setError('')
    const { error } = await authClient.resetPassword({ newPassword, token })
    setBusy(false)
    if (error) {
      setError(errorMessage(error))
      return
    }
    await navigate({ to: '/login', search: { notice: 'password-reset' } })
  }

  return (
    <AuthPage title="Choose a new password">
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        {error && <Alert kind="error">{error}</Alert>}
        <Field
          label="New password"
          name="password"
          type="password"
          required
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
          hint="At least 10 characters."
        />
        <Field
          label="Confirm new password"
          name="confirm"
          type="password"
          required
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
        />
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Saving…' : 'Save new password'}
        </Button>
      </form>
    </AuthPage>
  )
}
