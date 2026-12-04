import { Link, createFileRoute, redirect } from '@tanstack/react-router'

import { Logo } from '#/components/ui'
import { getCurrentUser } from '#/server/session'

export const Route = createFileRoute('/')({
  // Logged-in developers go straight to their dashboard.
  beforeLoad: async () => {
    if (await getCurrentUser()) throw redirect({ to: '/dashboard' })
  },
  component: Home,
})

function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <Logo />
        <nav className="flex items-center gap-3 text-[15px]">
          <a href="https://docs.finkhoz.com/platform" className="px-3 py-2 text-muted hover:text-ink">
            Docs
          </a>
          <Link to="/login" className="px-3 py-2 font-medium hover:text-brand-dark">
            Log in
          </Link>
          <Link
            to="/signup"
            className="rounded-lg bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark"
          >
            Sign up
          </Link>
        </nav>
      </header>

      <section className="flex flex-1 flex-col justify-center pb-24">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-dark">Finkhoz Platform</p>
        <h1 className="mt-4 max-w-2xl text-5xl font-bold leading-tight tracking-tight">
          Get your API keys for Finkhoz market intelligence.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
          Create an account, verify your email and, once Finkhoz approves it, create projects, API
          keys and approved IP addresses for your servers.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/signup"
            className="rounded-lg bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark"
          >
            Create an account
          </Link>
          <a
            href="https://docs.finkhoz.com/platform"
            className="rounded-lg border border-line bg-white px-5 py-3 font-semibold hover:bg-canvas"
          >
            Read the docs
          </a>
        </div>
      </section>
    </main>
  )
}
