// Reads the logged-in user on the server, for pages that need a login.

import { createServerFn } from '@tanstack/react-start'

import { sessionUser, type SessionUser } from './current-user'

export type CurrentUser = SessionUser

export const getCurrentUser = createServerFn({ method: 'GET' }).handler(
  async (): Promise<CurrentUser | null> => sessionUser(),
)
