// Small shared building blocks for forms and pages.

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

export function Logo({ className = 'h-7' }: { className?: string }) {
  return <img src="/logo-light.svg" alt="Finkhoz" className={className} />
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-white p-8 shadow-sm ${className}`}>{children}</div>
  )
}

export function Field({
  label,
  hint,
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input
        {...input}
        className="block w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:bg-canvas"
      />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' }) {
  const look =
    variant === 'primary'
      ? 'bg-brand text-white hover:bg-brand-dark'
      : 'border border-line bg-white text-ink hover:bg-canvas'
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-[15px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${look} ${className}`}
    >
      {children}
    </button>
  )
}

export function Alert({ kind, children }: { kind: 'error' | 'success' | 'info'; children: ReactNode }) {
  const look = {
    error: 'border-red-200 bg-red-50 text-red-800',
    success: 'border-green-200 bg-green-50 text-green-800',
    info: 'border-amber-200 bg-amber-50 text-amber-900',
  }[kind]
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${look}`}>
      {children}
    </div>
  )
}

/** Centered page with the logo on top, used by login, signup and similar pages. */
export function AuthPage({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-12">
      <a href="/" className="mb-8">
        <Logo className="h-8" />
      </a>
      <Card className="w-full max-w-md">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </Card>
    </main>
  )
}

/** Turns a Better Auth error into a friendly sentence. */
export function errorMessage(error: { code?: string; message?: string; status?: number } | null | undefined) {
  if (!error) return ''
  if (error.status === 429) return 'Too many attempts. Please wait a minute and try again.'
  switch (error.code) {
    case 'INVALID_EMAIL_OR_PASSWORD':
      return 'Wrong email or password.'
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return 'An account with this email already exists. Log in instead.'
    case 'PASSWORD_TOO_SHORT':
      return 'The password must be at least 10 characters.'
    case 'INVALID_TOKEN':
      return 'This link is invalid or has expired. Please request a new one.'
    default:
      return error.message || 'Something went wrong. Please try again.'
  }
}

export function Badge({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'grey'; children: ReactNode }) {
  const look = {
    green: 'bg-green-50 text-green-800 ring-green-200',
    amber: 'bg-amber-50 text-amber-900 ring-amber-200',
    red: 'bg-red-50 text-red-800 ring-red-200',
    grey: 'bg-neutral-100 text-neutral-600 ring-neutral-200',
  }[tone]
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${look}`}>
      {children}
    </span>
  )
}

/** Short date like "10 Dec 2026". */
export function formatDate(value: Date | string | null | undefined) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** The message from a failed server function, without technical prefixes. */
export function serverError(err: unknown) {
  const message = err instanceof Error ? err.message : String(err)
  try {
    // Validation errors arrive as a JSON list of issues
    const issues = JSON.parse(message) as { message?: string }[]
    if (Array.isArray(issues) && issues[0]?.message) return issues[0].message
  } catch {
    // not JSON
  }
  return message || 'Something went wrong. Please try again.'
}
