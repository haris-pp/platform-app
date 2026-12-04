import { createFileRoute } from '@tanstack/react-router'

import { auth } from '#/lib/auth'

// POST /api/logout ends the session and sends the browser to the login page.
// A plain form post, so logging out works even before the page's JavaScript has loaded.
export const Route = createFileRoute('/api/logout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const response = new Response(null, { status: 303, headers: { Location: '/login' } })
        try {
          const { headers } = await auth.api.signOut({ headers: request.headers, returnHeaders: true })
          for (const cookie of headers.getSetCookie()) response.headers.append('Set-Cookie', cookie)
        } catch {
          // Already logged out: just go to the login page.
        }
        return response
      },
    },
  },
})
