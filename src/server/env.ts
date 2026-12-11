// Server settings, read from environment variables.
// In development they come from the .env file (copy .env.example to .env).
// In production Docker passes them in. Never import this file in browser code.

import { config } from 'dotenv'

config({ path: ['.env', '.env.local'], quiet: true })

function required(name: string): string {
  const value = process.env[name]
  if (!value || value.trim() === '') {
    throw new Error(`${name} is not set. See .env.example.`)
  }
  return value.trim()
}

function optional(name: string, fallback: string): string {
  const value = process.env[name]
  return value && value.trim() !== '' ? value.trim() : fallback
}

export const env = {
  databaseUrl: required('DATABASE_URL'),

  // Public address of this site, e.g. https://platform.finkhoz.com
  siteUrl: required('BETTER_AUTH_URL'),
  // Long random value that signs login sessions (openssl rand -hex 32)
  authSecret: required('BETTER_AUTH_SECRET'),

  // Email (Mailpit in development, Amazon SES SMTP in production)
  smtpHost: required('SMTP_HOST'),
  smtpPort: Number(optional('SMTP_PORT', '587')),
  smtpUser: optional('SMTP_USER', ''),
  smtpPass: optional('SMTP_PASS', ''),
  // "true" only for port 465. Port 587 upgrades to TLS automatically.
  smtpSecure: optional('SMTP_SECURE', 'false') === 'true',
  mailFrom: required('MAIL_FROM'),

  // Secret for the admin APIs (/api/admin/*), used by the Finkhoz console
  // and the admin command. At least 32 characters (openssl rand -hex 32).
  adminApiKey: required('ADMIN_API_KEY'),
}

if (env.adminApiKey.length < 32) {
  throw new Error('ADMIN_API_KEY must be at least 32 characters (openssl rand -hex 32).')
}

if (env.authSecret.length < 32) {
  throw new Error('BETTER_AUTH_SECRET must be at least 32 characters (openssl rand -hex 32).')
}
