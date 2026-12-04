import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, AuthPage, Button, Field, errorMessage } from '#/components/ui'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/signup')({ component: SignupPage })

function SignupPage() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const password = String(form.get('password'))
    if (password !== String(form.get('confirm'))) {
      setError('The two passwords are not the same.')
      return
    }
    setBusy(true)
    setError('')
    const email = String(form.get('email')).trim()
    const { error } = await authClient.signUp.email({
      name: String(form.get('name')).trim(),
      email,
      password,
      organization: String(form.get('organization')).trim(),
      callbackURL: '/dashboard', // where the verification link lands
    })
    setBusy(false)
    if (error) {
      setError(errorMessage(error))
      return
    }
    await navigate({ to: '/check-email', search: { email } })
  }

  return (
    <AuthPage
      title="Create your account"
      subtitle="After you verify your email, Finkhoz reviews your account before API access is enabled."
    >
      <form method="post" onSubmit={onSubmit} className="space-y-4">
        {error && <Alert kind="error">{error}</Alert>}
        <Field label="Full name" name="name" required autoComplete="name" maxLength={100} />
        <Field
          label="Organisation"
          name="organization"
          required
          autoComplete="organization"
          maxLength={150}
          hint="Your company or organisation name."
        />
        <Field label="Work email" name="email" type="email" required autoComplete="email" maxLength={200} />
        <Field
          label="Password"
          name="password"
          type="password"
          required
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
          hint="At least 10 characters."
        />
        <Field
          label="Confirm password"
          name="confirm"
          type="password"
          required
          minLength={10}
          maxLength={128}
          autoComplete="new-password"
        />
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Creating account…' : 'Create account'}
        </Button>
        <p className="text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-dark hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthPage>
  )
}
