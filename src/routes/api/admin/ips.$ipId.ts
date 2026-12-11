import { createFileRoute } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'

import { db } from '#/db'
import { IP_STATUSES, project, projectIp, user, type IpStatus } from '#/db/schema'
import { isAdmin, json, readJson, unauthorized } from '#/server/admin-api'
import { ipReviewed } from '#/server/emails'
import { env } from '#/server/env'
import { sendMail } from '#/server/mailer'

// PATCH /api/admin/ips/{id}   body: {"status": "approved" | "rejected" | "pending"}
export const Route = createFileRoute('/api/admin/ips/$ipId')({
  server: {
    handlers: {
      PATCH: async ({ request, params }) => {
        if (!isAdmin(request)) return unauthorized()
        if (!/^[0-9a-f-]{36}$/i.test(params.ipId)) return json({ error: 'IP request not found' }, 404)
        const body = await readJson(request)
        const status = body?.status
        if (typeof status !== 'string' || !IP_STATUSES.includes(status as IpStatus)) {
          return json({ error: `status must be one of: ${IP_STATUSES.join(', ')}` }, 400)
        }

        const [row] = await db
          .select({ ip: projectIp, ownerName: user.name, ownerEmail: user.email })
          .from(projectIp)
          .innerJoin(project, eq(projectIp.projectId, project.id))
          .innerJoin(user, eq(project.userId, user.id))
          .where(eq(projectIp.id, params.ipId))
        if (!row) return json({ error: 'IP request not found' }, 404)

        const [updated] = await db
          .update(projectIp)
          .set({ status: status as IpStatus, reviewedAt: status === 'pending' ? null : new Date() })
          .where(eq(projectIp.id, params.ipId))
          .returning({ id: projectIp.id, ip: projectIp.cidr, status: projectIp.status })

        if (status !== 'pending' && row.ip.status !== status) {
          const mail = ipReviewed(row.ownerName, row.ip.cidr, status === 'approved', `${env.siteUrl}/dashboard`)
          void sendMail(row.ownerEmail, mail.subject, mail.html, mail.text).catch(() => {})
        }
        return json({ ip: updated })
      },
    },
  },
})
