// Login, signup and email verification, using the Better Auth library.
// Better Auth serves its own endpoints under /api/auth/* (see routes/api/auth/$.ts).

import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { tanstackStartCookies } from 'better-auth/tanstack-start'

import { db } from '#/db'
import * as schema from '#/db/schema'
import { resetPassword, verifyEmail } from '#/server/emails'
import { env } from '#/server/env'
import { sendMail } from '#/server/mailer'

export const auth = betterAuth({
  baseURL: env.siteUrl,
  secret: env.authSecret,
  trustedOrigins: [env.siteUrl],
  database: drizzleAdapter(db, { provider: 'pg', schema }),

  emailAndPassword: {
    enabled: true,
    // No login until the email address is verified.
    requireEmailVerification: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      const mail = resetPassword(user.name, url)
      // Not awaited, so the response time does not reveal whether the email exists.
      void sendMail(user.email, mail.subject, mail.html, mail.text).catch(() => {})
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true, // a new link if someone tries to log in before verifying
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      const mail = verifyEmail(user.name, url)
      void sendMail(user.email, mail.subject, mail.html, mail.text).catch(() => {})
    },
  },

  user: {
    additionalFields: {
      // Asked at signup
      organization: { type: 'string', required: true, input: true },
      // Set only by a Finkhoz admin (input: false = a user can never set it)
      status: { type: 'string', required: false, defaultValue: 'pending', input: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refreshed once a day while in use
  },

  // Limits repeated login/signup attempts per IP address.
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60, max: 3 },
      '/request-password-reset': { window: 60, max: 3 },
      '/send-verification-email': { window: 60, max: 3 },
    },
  },

  advanced: {
    // Behind Cloudflare/Nginx the visitor's IP comes in these headers.
    ipAddress: { ipAddressHeaders: ['cf-connecting-ip', 'x-forwarded-for'] },
    useSecureCookies: env.siteUrl.startsWith('https://'),
  },

  plugins: [tanstackStartCookies()],
})

export type Session = typeof auth.$Infer.Session
