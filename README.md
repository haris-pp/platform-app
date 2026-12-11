# Finkhoz Platform app

The developer portal at **platform.finkhoz.com**: the **control plane** of the Finkhoz Platform API.

Developers sign up, verify their email and, once a Finkhoz admin approves them, create projects,
API keys and approved IP addresses. The API gateway (`platform-api`, the data plane) gets the
current keys, IPs and limits from this app and enforces them on every API call.

Built with [TanStack Start](https://tanstack.com/start) (React + TypeScript),
[Better Auth](https://www.better-auth.com) (login), [Drizzle](https://orm.drizzle.team)
(database) and PostgreSQL.

## Status

| Part | Status |
| --- | --- |
| Signup, email verification, login, logout, password reset | Done |
| Account status (waiting for approval / approved / rejected / disabled) | Done |
| Projects, API keys (shown once, revoke), IP requests | Done |
| Admin APIs (`/api/admin/*`) + `npm run admin` command | Done |
| Emails: verify, reset password, account approved, IP reviewed | Done |
| Config feed for the gateway (`/api/control`) | Next |
| Admin pages in the Finkhoz console | Next (when the console repo is shared) |

## Run it on your computer

You need **Node.js 22 or newer** and **Docker Desktop**.

1. Create your settings file:

   ```bash
   cp .env.example .env
   ```

   Open `.env` and set `BETTER_AUTH_SECRET` and `ADMIN_API_KEY`, each to a different
   random value. Create one with:

   ```bash
   openssl rand -hex 32
   ```

2. Start Postgres and the test mailbox:

   ```bash
   docker compose up -d
   ```

3. Install and create the database tables:

   ```bash
   npm install
   npm run db:migrate
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

| Open | What |
| --- | --- |
| http://localhost:3000 | The platform app |
| http://localhost:8025 | Mailpit: every email the app sends lands here (nothing goes to real inboxes) |

### Try the flow

1. Sign up at http://localhost:3000/signup.
2. Open http://localhost:8025, open the "Verify your email" message and click the button.
3. You land on the dashboard: **Waiting for approval**.
4. In a second terminal, approve the account (the app must be running):

   ```bash
   npm run admin -- users pending
   npm run admin -- approve-user you@example.com
   ```

   An "account approved" email arrives in Mailpit. Reload the dashboard.
5. Create a project, create an API key (copy it: it is shown only once) and add an IP.
6. Approve the IP:

   ```bash
   npm run admin -- ips pending
   npm run admin -- approve-ip <id from the list>
   ```

## Admin command

Until the admin pages are in the Finkhoz console, admins use this command. It calls the same
admin APIs the console will use, with `ADMIN_API_KEY` from `.env`.

| Command | What it does |
| --- | --- |
| `npm run admin -- users [pending\|approved\|rejected\|disabled]` | List accounts |
| `npm run admin -- approve-user <email>` | Approve an account (emails the developer) |
| `npm run admin -- reject-user <email>` | Reject an account (logs them out) |
| `npm run admin -- disable-user <email>` | Disable an account (logs them out) |
| `npm run admin -- ips [pending\|approved\|rejected]` | List IP requests |
| `npm run admin -- approve-ip <id>` | Approve an IP (emails the developer) |
| `npm run admin -- reject-ip <id>` | Reject an IP |

To run it against a server, set `ADMIN_BASE_URL=https://platform.finkhoz.com` and that
server's `ADMIN_API_KEY` in `.env`.

## Admin APIs

For the Finkhoz console. Every request needs `Authorization: Bearer <ADMIN_API_KEY>`.
Call them only from the console's server side, never from a browser.

| Method and path | Body | What it does |
| --- | --- | --- |
| `GET /api/admin/users?status=&email=` | | List accounts (both filters optional) |
| `PATCH /api/admin/users/{id}` | `{"status": "approved"}` | Set status: `pending`, `approved`, `rejected`, `disabled` |
| `GET /api/admin/ips?status=` | | List IP requests with project and developer |
| `PATCH /api/admin/ips/{id}` | `{"status": "approved"}` | Set status: `pending`, `approved`, `rejected` |

Rules: an account can be approved only after its email is verified; rejecting or disabling an
account logs it out everywhere.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app with live reload on port 3000 |
| `npm run build` | Build for production (output in `.output/`) |
| `npm run start` | Run the production build |
| `npm run typecheck` | Check the TypeScript code for errors |
| `npm run db:generate -- --name <name>` | Create a new migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to the database |
| `npm run db:studio` | Browse the database in your browser |

## Project layout

| Path | What it holds |
| --- | --- |
| `src/routes/` | Pages and server routes (one file per URL) |
| `src/routes/api/auth/$.ts` | Better Auth endpoints (`/api/auth/*`: sign up, sign in, verify email, reset password) |
| `src/routes/api/logout.ts` | Log out |
| `src/routes/api/admin/` | Admin APIs (users, IPs) |
| `src/routes/_app.tsx` | Layout for logged-in pages (header, login check) |
| `src/routes/_app/dashboard.tsx` | Dashboard: account status and projects |
| `src/routes/_app/projects.$projectId.tsx` | One project: API keys and IP addresses |
| `src/server/projects.ts` | Server functions for projects, keys and IPs (with ownership checks) |
| `src/server/keys.ts` | API key generation in the gateway's format |
| `scripts/admin.mjs` | The `npm run admin` command |
| `src/lib/auth.ts` | Login settings: email verification, password rules, sessions, rate limits |
| `src/db/schema.ts` | Database tables |
| `drizzle/` | Migrations created from the schema (commit these) |
| `src/server/` | Server-only code: settings (`env.ts`), email sending, current user |
| `src/components/ui.tsx` | Shared form and page components |
| `docker-compose.yml` | Local Postgres + Mailpit |

## Database

All tables live in the Postgres schema **`platform`** (`platform.user`, `platform.project`,
`platform.api_key`, `platform.project_ip`, plus Better Auth's `session`, `account` and
`verification`). This lets the platform app and the gateway share **one database** later
without name clashes: the gateway's own tables stay in `public`, and migrations here only
touch `platform`.

API keys use the same format as the gateway: `fk_live_` + 43 characters. Only the first 16
characters and the SHA-256 hash are stored, never the key itself.

## Security notes

- Never commit `.env`. It holds the session secret and, in production, the SES credentials.
- Login requires a verified email. New accounts start as `pending`; only a Finkhoz admin can
  change the status (users can never set it themselves).
- Login, signup and reset requests are rate limited per IP address.
- Passwords: 10 to 128 characters, stored hashed by Better Auth.
- Projects, keys and IPs can only be changed by their owner, and only when the account is
  approved. A full API key is shown once and never stored.
- IPs: single public addresses, or ranges up to /24 (IPv4) and /64 (IPv6). Loopback and
  "any address" are refused.
- Limits: 20 projects per account, 10 active keys and 20 IPs per project.

## Emails in production

Set the SMTP values in `.env` to Amazon SES SMTP credentials, for example
`SMTP_HOST=email-smtp.ap-south-1.amazonaws.com`, `SMTP_PORT=587`, `SMTP_USER`/`SMTP_PASS`
from SES, and `MAIL_FROM` to a verified sender address. No code change is needed.
