import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'

import { db } from '#/db'
import { USER_STATUSES, session, user, type UserStatus } from '#/db/schema'
import { isAdmin, json, readJson, unauthorized } from '#/server/admin-api'
import { accountApproved } from '#/server/emails'
import { env } from '#/server/env'
import { sendMail } from '#/server/mailer'

// PATCH /api/admin/users/{id}   body: {"status": "approved" | "rejected" | "disabled" | "pending"}
export const Route = createFileRoute('/api/admin/users/$userId')({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (!isAdmin(request)) return unauthorized()
        const body = await readJson(request)
        const status = body?.status
        if (typeof status !== 'string' || !USER_STATUSES.includes(status as UserStatus)) {
          return json({ error: `status must be one of: ${USER_STATUSES.join(', ')}` }, 400)
        }

        const existing = await db.query.user.findFirst({ where: eq(user.id, params.userId) })
        if (!existing) return json({ error: 'user not found' }, 404)
        if (status === 'approved' && !existing.emailVerified) {
          return json({ error: 'the user has not verified their email yet' }, 409)
        }

        const [updated] = await db
          .update(user)
          .set({ status: status as UserStatus, statusChangedAt: new Date() })
          .where(eq(user.id, params.userId))
          .returning({ id: user.id, email: user.email, status: user.status })

        // A disabled or rejected account is logged out everywhere.
        if (status === 'disabled' || status === 'rejected') {
          await db.delete(session).where(eq(session.userId, params.userId))
        }
        // Tell the developer when they are approved.
        if (status === 'approved' && existing.status !== 'approved') {
          const mail = accountApproved(existing.name, `${env.siteUrl}/dashboard`)
          void sendMail(existing.email, mail.subject, mail.html, mail.text).catch(() => {})
        }
        return json({ user: updated })
      },
    },
  },
})
