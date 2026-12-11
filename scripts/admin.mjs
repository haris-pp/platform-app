#!/usr/bin/env node
// Admin command for the platform app, until the admin pages are in the Finkhoz console.
// It calls the same admin APIs the console will use.
//
//   npm run admin -- users [pending|approved|rejected|disabled]
//   npm run admin -- approve-user <email>
//   npm run admin -- reject-user <email>
//   npm run admin -- disable-user <email>
//   npm run admin -- ips [pending|approved|rejected]
//   npm run admin -- approve-ip <id>
//   npm run admin -- reject-ip <id>
//
// Reads BETTER_AUTH_URL (the site address) and ADMIN_API_KEY from .env.

import { config } from 'dotenv'

config({ path: ['.env', '.env.local'], quiet: true })

const base = (process.env.ADMIN_BASE_URL || process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '')
const key = process.env.ADMIN_API_KEY

function fail(message) {
  console.error(`Error: ${message}`)
  process.exit(1)
}

async function call(method, path, body) {
  let res
  try {
    res = await fetch(base + path, {
      method,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    fail(`cannot reach ${base}. Is the app running (npm run dev)?`)
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) fail(`${res.status} ${data.error ?? res.statusText}`)
  return data
}

function table(rows, columns) {
  if (rows.length === 0) return console.log('(none)')
  const widths = columns.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c] ?? '').length)))
  const line = (cells) => cells.map((v, i) => String(v ?? '').padEnd(widths[i])).join('  ')
  console.log(line(columns))
  console.log(line(widths.map((w) => '-'.repeat(w))))
  for (const r of rows) console.log(line(columns.map((c) => r[c])))
}

const date = (d) => (d ? new Date(d).toISOString().slice(0, 16).replace('T', ' ') : '')

async function userByEmail(email) {
  if (!email) fail('give the email address, e.g. npm run admin -- approve-user dev@company.com')
  const { users } = await call('GET', `/api/admin/users?email=${encodeURIComponent(email)}`)
  if (users.length === 0) fail(`no account with email ${email}`)
  return users[0]
}

async function setUserStatus(email, status) {
  const u = await userByEmail(email)
  await call('PATCH', `/api/admin/users/${u.id}`, { status })
  console.log(`${u.email} (${u.organization}) is now ${status}.`)
}

async function setIpStatus(id, status) {
  if (!id) fail('give the IP request id from "npm run admin -- ips"')
  const { ip } = await call('PATCH', `/api/admin/ips/${encodeURIComponent(id)}`, { status })
  console.log(`IP ${ip.ip} is now ${ip.status}.`)
}

const [command, arg] = process.argv.slice(2)
if (!key) fail('ADMIN_API_KEY is not set in .env')

switch (command) {
  case 'users': {
    const { users } = await call('GET', `/api/admin/users${arg ? `?status=${arg}` : ''}`)
    table(
      users.map((u) => ({ ...u, emailVerified: u.emailVerified ? 'yes' : 'no', createdAt: date(u.createdAt) })),
      ['email', 'name', 'organization', 'emailVerified', 'status', 'createdAt'],
    )
    break
  }
  case 'approve-user':
    await setUserStatus(arg, 'approved')
    break
  case 'reject-user':
    await setUserStatus(arg, 'rejected')
    break
  case 'disable-user':
    await setUserStatus(arg, 'disabled')
    break
  case 'ips': {
    const { ips } = await call('GET', `/api/admin/ips${arg ? `?status=${arg}` : ''}`)
    table(
      ips.map((r) => ({ ...r, createdAt: date(r.createdAt) })),
      ['id', 'ip', 'status', 'projectName', 'userEmail', 'note', 'createdAt'],
    )
    break
  }
  case 'approve-ip':
    await setIpStatus(arg, 'approved')
    break
  case 'reject-ip':
    await setIpStatus(arg, 'rejected')
    break
  default:
    console.log(`Usage:
  npm run admin -- users [pending|approved|rejected|disabled]
  npm run admin -- approve-user <email>
  npm run admin -- reject-user <email>
  npm run admin -- disable-user <email>
  npm run admin -- ips [pending|approved|rejected]
  npm run admin -- approve-ip <id>
  npm run admin -- reject-ip <id>`)
    process.exit(command ? 1 : 0)
}
