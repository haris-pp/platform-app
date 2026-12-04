import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { Alert, AuthPage, Button } from '#/components/ui'
import { authClient } from '#/lib/auth-client'

export const Route = createFileRoute('/check-email')({
  validateSearch: (search: Record<string, unknown>): { email?: string } => ({
    email: typeof search.email === 'string' ? search.email : undefined,
  }),
  component: CheckEmailPage,
})

function CheckEmailPage() {
  const { email = '' } = Route.useSearch()
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  async function resend() {
    setBusy(true)
    await authClient.sendVerificationEmail({ email, callbackURL: '/dashboard' })
    setBusy(false)
    setSent(true)
  }

  return (
    <AuthPage title="Check your email">
      <div className="space-y-4 text-[15px] leading-relaxed">
        <p>
          We sent a verification link to <strong>{email || 'your email address'}</strong>. Click it to
          activate your account. The link is valid for 1 hour.
        </p>
        <p className="text-muted">Can't find it? Check your spam folder.</p>
        {sent && <Alert kind="success">If the account exists, a new link is on its way.</Alert>}
        {email && (
          <Button variant="secondary" onClick={resend} disabled={busy || sent} className="w-full">
            {busy ? 'Sending…' : 'Send the link again'}
          </Button>
        )}
        <p className="text-center text-sm">
          <Link to="/login" className="font-medium text-brand-dark hover:underline">
            Back to log in
          </Link>
        </p>
      </div>
    </AuthPage>
  )
}
