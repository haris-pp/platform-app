import { Link, createFileRoute, useNavigate, useRouter } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, AuthPage, Button, Field, errorMessage } from '#/components/ui'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): { notice?: string; error?: string } => ({
    // Shown after a password reset or when a verification link has expired
    notice: typeof search.notice === 'string' ? search.notice : undefined,
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  component: LoginPage,
})

function LoginPage() {
  const { notice, error: linkError } = Route.useSearch()
  const navigate = useNavigate()
  const router = useRouter()
  const [error, setError] = useState(linkError ? errorMessage({ code: linkError }) : '')
  const [unverified, setUnverified] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    setUnverified(false)
    const { error } = await authClient.signIn.email({
      email: String(form.get('email')).trim(),
      password: String(form.get('password')),
      callbackURL: '/dashboard',
    })
    setBusy(false)
    if (error) {
      if (error.code === 'EMAIL_NOT_VERIFIED') setUnverified(true)
      else setError(errorMessage(error))
      return
    }
    await router.invalidate()
    await navigate({ to: '/dashboard' })
  }

  return (
    <AuthPage title="Log in" subtitle="Welcome back to the Finkhoz Platform.">
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        {notice === 'password-reset' && (
          <Alert kind="success">Your password was changed. Log in with the new password.</Alert>
        )}
        {error && <Alert kind="error">{error}</Alert>}
        {unverified && (
          <Alert kind="info">
            Please verify your email first. We just sent you a new verification link.
          </Alert>
        )}
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required autoComplete="current-password" />
        <div className="text-right text-sm">
          <Link to="/forgot-password" className="text-brand-dark hover:underline">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Logging in…' : 'Log in'}
        </Button>
        <p className="text-center text-sm text-muted">
          No account yet?{' '}
          <Link to="/signup" className="font-medium text-brand-dark hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </AuthPage>
  )
}
