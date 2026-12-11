// Helpers for server functions: who is calling, and are they allowed?

import { getRequestHeaders } from '@tanstack/react-start/server'

import type { UserStatus } from '#/db/schema'
import { auth } from '#/lib/auth'

export type SessionUser = {
  id: string
  name: string
  email: string
  organization: string
  status: UserStatus
}

export async function sessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: getRequestHeaders() })
  if (!session) return null
  const u = session.user as typeof session.user & { organization: string; status: UserStatus }
  return { id: u.id, name: u.name, email: u.email, organization: u.organization, status: u.status }
}

/** For actions that need an approved account (projects, keys, IPs). */
export async function requireApprovedUser(): Promise<SessionUser> {
  const user = await sessionUser()
  if (!user) throw new Error('Please log in again.')
  if (user.status !== 'approved') throw new Error('Your account is not approved yet.')
  return user
}
