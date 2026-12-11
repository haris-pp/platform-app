import { createFileRoute } from '@tanstack/react-router'
import { desc, eq } from 'drizzle-orm'

import { db } from '#/db'
import { IP_STATUSES, project, projectIp, user, type IpStatus } from '#/db/schema'
import { isAdmin, json, unauthorized } from '#/server/admin-api'

// GET /api/admin/ips?status=pending
// Lists IP requests with their project and developer, newest first.
export const Route = createFileRoute('/api/admin/ips')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAdmin(request)) return unauthorized()
        const status = new URL(request.url).searchParams.get('status')
        if (status && !IP_STATUSES.includes(status as IpStatus)) {
          return json({ error: `status must be one of: ${IP_STATUSES.join(', ')}` }, 400)
        }
        const rows = await db
          .select({
            id: projectIp.id,
            ip: projectIp.cidr,
            note: projectIp.note,
            status: projectIp.status,
            createdAt: projectIp.createdAt,
            reviewedAt: projectIp.reviewedAt,
            projectId: project.id,
            projectName: project.name,
            userId: user.id,
            userEmail: user.email,
            organization: user.organization,
            userStatus: user.status,
          })
          .from(projectIp)
          .innerJoin(project, eq(projectIp.projectId, project.id))
          .innerJoin(user, eq(project.userId, user.id))
          .where(status ? eq(projectIp.status, status as IpStatus) : undefined)
          .orderBy(desc(projectIp.createdAt))
          .limit(500)
        return json({ ips: rows })
      },
    },
  },
})
