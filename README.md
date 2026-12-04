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
| Account status screen (waiting for approval / approved / disabled) | Done |
| Projects, API keys, IP requests | Next |
| Admin APIs (`/api`, for the Finkhoz console) | Next |
| Config feed for the gateway (`/api/control`) | Next |

## Run it on your computer

You need **Node.js 22 or newer** and **Docker Desktop**.

1. Create your settings file:

   ```bash
   cp .env.example .env
   ```

   Open `.env` and set `BETTER_AUTH_SECRET` to a random value. Create one with:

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
4. Log out, log in, and try "Forgot password?" (the reset email also arrives in Mailpit).

Until the admin APIs are ready, approve an account directly in the database:

```bash
docker compose exec postgres psql -U platform -c "update platform.user set status = 'approved' where email = 'you@example.com';"
```

Then reload the dashboard.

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

## Emails in production

Set the SMTP values in `.env` to Amazon SES SMTP credentials, for example
`SMTP_HOST=email-smtp.ap-south-1.amazonaws.com`, `SMTP_PORT=587`, `SMTP_USER`/`SMTP_PASS`
from SES, and `MAIL_FROM` to a verified sender address. No code change is needed.
