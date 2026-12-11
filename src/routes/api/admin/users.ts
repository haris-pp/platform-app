import { createFileRoute } from '@tanstack/react-router'
import { and, desc, eq, type SQL } from 'drizzle-orm'

import { db } from '#/db'
import { USER_STATUSES, user, type UserStatus } from '#/db/schema'
import { isAdmin, json, unauthorized } from '#/server/admin-api'

// GET /api/admin/users?status=pending&email=a@b.com
// Lists developer accounts, newest first. Both filters are optional.
export const Route = createFileRoute('/api/admin/users')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAdmin(request)) return unauthorized()
        const url = new URL(request.url)
        const status = url.searchParams.get('status')
        const email = url.searchParams.get('email')

        const filters: SQL[] = []
        if (status) {
          if (!USER_STATUSES.includes(status as UserStatus)) {
            return json({ error: `status must be one of: ${USER_STATUSES.join(', ')}` }, 400)
          }
          filters.push(eq(user.status, status as UserStatus))
        }
        if (email) filters.push(eq(user.email, email.trim().toLowerCase()))

        const rows = await db
          .select({
            id: user.id,
            name: user.name,
            email: user.email,
            organization: user.organization,
            emailVerified: user.emailVerified,
            status: user.status,
            createdAt: user.createdAt,
            statusChangedAt: user.statusChangedAt,
          })
          .from(user)
          .where(filters.length ? and(...filters) : undefined)
          .orderBy(desc(user.createdAt))
          .limit(500)
        return json({ users: rows })
      },
    },
  },
})
