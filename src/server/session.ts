// Reads the logged-in user on the server, for pages that need a login.

import { createServerFn } from '@tanstack/react-start'
import { getRequestHeaders } from '@tanstack/react-start/server'

import type { UserStatus } from '#/db/schema'
import { auth } from '#/lib/auth'

export type CurrentUser = {
  id: string
  name: string
  email: string
  organization: string
  status: UserStatus
}

export const getCurrentUser = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CurrentUser | null> => {
    const session = await auth.api.getSession({ headers: getRequestHeaders() })
    if (!session) return null
    const u = session.user as typeof session.user & { organization: string; status: UserStatus }
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      organization: u.organization,
      status: u.status,
    }
  },
)
