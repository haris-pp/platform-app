import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, AuthPage, Button, Field, errorMessage } from '#/components/ui'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/forgot-password')({ component: ForgotPasswordPage })

function ForgotPasswordPage() {
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const { error } = await authClient.requestPasswordReset({
      email: String(form.get('email')).trim(),
      redirectTo: '/reset-password',
    })
    setBusy(false)
    if (error) setError(errorMessage(error))
    else setDone(true)
  }

  return (
    <AuthPage title="Forgot your password?" subtitle="Enter your email and we'll send you a reset link.">
      {done ? (
        <div className="space-y-4">
          <Alert kind="success">
            If an account exists for that email, a reset link is on its way. It is valid for 1 hour.
          </Alert>
          <p className="text-center text-sm">
            <Link to="/login" className="font-medium text-brand-dark hover:underline">
              Back to log in
            </Link>
          </p>
        </div>
      ) : (
        <form method="post" onSubmit={onSubmit} className="space-y-4">
          {error && <Alert kind="error">{error}</Alert>}
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? 'Sending…' : 'Send reset link'}
          </Button>
          <p className="text-center text-sm">
            <Link to="/login" className="font-medium text-brand-dark hover:underline">
              Back to log in
            </Link>
          </p>
        </form>
      )}
    </AuthPage>
  )
}
