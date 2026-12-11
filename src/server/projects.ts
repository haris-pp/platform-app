// Server functions for the developer's projects, API keys and IP addresses.
// Every function checks that the caller is logged in, approved, and owns the project.

import { createServerFn } from '@tanstack/react-start'
import { and, count, desc, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db'
import { apiKey, project, projectIp } from '#/db/schema'
import { requireApprovedUser } from './current-user'
import { checkIp } from './ip'
import { generateApiKey } from './keys'

const MAX_PROJECTS = 20
const MAX_ACTIVE_KEYS = 10 // per project
const MAX_IPS = 20 // per project

const uuid = z.string().uuid()

/** Finds a project of the current user, or fails. */
async function ownProject(userId: string, projectId: string) {
  const row = await db.query.project.findFirst({
    where: and(eq(project.id, projectId), eq(project.userId, userId)),
  })
  if (!row) throw new Error('Project not found.')
  return row
}

// ---------------------------------------------------------------- projects

export const listProjects = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await requireApprovedUser()
  const rows = await db.query.project.findMany({
    where: eq(project.userId, user.id),
    orderBy: desc(project.createdAt),
    with: {
      apiKeys: { columns: { id: true, revokedAt: true } },
      ips: { columns: { id: true, status: true } },
    },
  })
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    createdAt: p.createdAt,
    activeKeys: p.apiKeys.filter((k) => !k.revokedAt).length,
    approvedIps: p.ips.filter((ip) => ip.status === 'approved').length,
    pendingIps: p.ips.filter((ip) => ip.status === 'pending').length,
  }))
})

export const getProject = createServerFn({ method: 'GET' })
  .validator(z.object({ projectId: uuid }))
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    await ownProject(user.id, data.projectId)
    const p = await db.query.project.findFirst({
      where: eq(project.id, data.projectId),
      with: {
        // Never send key hashes to the browser
        apiKeys: {
          columns: { id: true, name: true, prefix: true, createdAt: true, revokedAt: true },
          orderBy: desc(apiKey.createdAt),
        },
        ips: { orderBy: desc(projectIp.createdAt) },
      },
    })
    return p!
  })

export const createProject = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      name: z.string().trim().min(1, 'Enter a project name.').max(80),
      description: z.string().trim().max(300).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    const [{ total }] = await db.select({ total: count() }).from(project).where(eq(project.userId, user.id))
    if (total >= MAX_PROJECTS) throw new Error(`You can have up to ${MAX_PROJECTS} projects.`)
    const [row] = await db
      .insert(project)
      .values({ userId: user.id, name: data.name, description: data.description || null })
      .returning({ id: project.id })
    return row
  })

export const deleteProject = createServerFn({ method: 'POST' })
  .validator(z.object({ projectId: uuid }))
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    await ownProject(user.id, data.projectId)
    // Its keys and IPs are deleted with it (ON DELETE CASCADE).
    await db.delete(project).where(eq(project.id, data.projectId))
    return { ok: true }
  })

// ---------------------------------------------------------------- API keys

export const createApiKey = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      projectId: uuid,
      name: z.string().trim().min(1, 'Enter a name for the key.').max(80),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    await ownProject(user.id, data.projectId)
    const [{ total }] = await db
      .select({ total: count() })
      .from(apiKey)
      .where(and(eq(apiKey.projectId, data.projectId), isNull(apiKey.revokedAt)))
    if (total >= MAX_ACTIVE_KEYS) {
      throw new Error(`A project can have up to ${MAX_ACTIVE_KEYS} active keys. Revoke one first.`)
    }
    const key = generateApiKey()
    await db.insert(apiKey).values({
      projectId: data.projectId,
      name: data.name,
      prefix: key.prefix,
      keyHash: key.hash,
    })
    // The only time the full key leaves the server.
    return { key: key.plain }
  })

export const revokeApiKey = createServerFn({ method: 'POST' })
  .validator(z.object({ projectId: uuid, keyId: uuid }))
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    await ownProject(user.id, data.projectId)
    await db
      .update(apiKey)
      .set({ revokedAt: new Date() })
      .where(and(eq(apiKey.id, data.keyId), eq(apiKey.projectId, data.projectId), isNull(apiKey.revokedAt)))
    return { ok: true }
  })

// ---------------------------------------------------------------- IP addresses

export const addIp = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      projectId: uuid,
      ip: z.string().max(60),
      note: z.string().trim().max(120).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    await ownProject(user.id, data.projectId)
    const checked = checkIp(data.ip)
    if (!checked.ok) throw new Error(checked.error)

    const [{ total }] = await db
      .select({ total: count() })
      .from(projectIp)
      .where(eq(projectIp.projectId, data.projectId))
    if (total >= MAX_IPS) throw new Error(`A project can have up to ${MAX_IPS} IP addresses.`)

    try {
      await db.insert(projectIp).values({
        projectId: data.projectId,
        cidr: checked.value,
        note: data.note || null,
      })
    } catch (err) {
      if ((err as { cause?: { code?: string } }).cause?.code === '23505' || (err as { code?: string }).code === '23505') {
        throw new Error('This IP address is already in the project.')
      }
      throw err
    }
    return { ok: true }
  })

export const removeIp = createServerFn({ method: 'POST' })
  .validator(z.object({ projectId: uuid, ipId: uuid }))
  .handler(async ({ data }) => {
    const user = await requireApprovedUser()
    await ownProject(user.id, data.projectId)
    await db.delete(projectIp).where(and(eq(projectIp.id, data.ipId), eq(projectIp.projectId, data.projectId)))
    return { ok: true }
  })
