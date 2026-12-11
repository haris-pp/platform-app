// Shared code for the admin APIs (/api/admin/*).
// Callers (the Finkhoz console, "npm run admin") send:
//   Authorization: Bearer <ADMIN_API_KEY>

import { timingSafeEqual } from 'node:crypto'

import { env } from './env'

export function isAdmin(request: Request): boolean {
  const header = request.headers.get('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  const a = Buffer.from(token)
  const b = Buffer.from(env.adminApiKey)
  // Constant-time compare, so the key cannot be guessed by timing
  return a.length === b.length && timingSafeEqual(a, b)
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

export const unauthorized = () => json({ error: 'invalid admin API key' }, 401)

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await request.json()
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}
