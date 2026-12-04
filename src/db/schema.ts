// Database tables for the platform app.
//
// Every table lives in its own Postgres schema, "platform", so it can share
// one database with the API gateway (whose tables stay in "public") without
// any name clashes.
//
// After changing this file:  npm run db:generate  (creates a migration)
//                            npm run db:migrate   (applies it)

import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  index,
  inet,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const platform = pgSchema('platform')

// ---------------------------------------------------------------------------
// Accounts (managed by Better Auth: sign up, login, email verification)
// ---------------------------------------------------------------------------

/** Account status, set by a Finkhoz admin. Only "approved" accounts get API access. */
export const USER_STATUSES = ['pending', 'approved', 'rejected', 'disabled'] as const
export type UserStatus = (typeof USER_STATUSES)[number]

export const user = platform.table('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  // Our own fields
  organization: text('organization').notNull(),
  status: text('status').$type<UserStatus>().default('pending').notNull(),
  statusChangedAt: timestamp('status_changed_at'),
})

export const session = platform.table(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (t) => [index('session_user_id_idx').on(t.userId)],
)

export const account = platform.table(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('account_user_id_idx').on(t.userId)],
)

export const verification = platform.table(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
)

// ---------------------------------------------------------------------------
// Projects, API keys and IP addresses
// ---------------------------------------------------------------------------

/** A project is one app a developer builds. It has its own keys and IPs. */
export const project = platform.table(
  'project',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (t) => [index('project_user_id_idx').on(t.userId)],
)

/**
 * API keys. Same format as the gateway (Phase 1):
 *   fk_live_ + 43 characters; we store only the first 16 characters (prefix)
 *   and the SHA-256 hash, never the key itself.
 */
export const apiKey = platform.table(
  'api_key',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => project.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    prefix: text('prefix').notNull(),
    keyHash: text('key_hash').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    revokedAt: timestamp('revoked_at'),
  },
  (t) => [
    uniqueIndex('api_key_key_hash_idx').on(t.keyHash),
    index('api_key_project_id_idx').on(t.projectId),
  ],
)

/** IP status: the developer asks, a Finkhoz admin decides. */
export const IP_STATUSES = ['pending', 'approved', 'rejected'] as const
export type IpStatus = (typeof IP_STATUSES)[number]

export const projectIp = platform.table(
  'project_ip',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => project.id, { onDelete: 'cascade' }),
    // A single address (1.2.3.4) or a range (1.2.3.0/24)
    cidr: inet('cidr').notNull(),
    note: text('note'),
    status: text('status').$type<IpStatus>().default('pending').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    reviewedAt: timestamp('reviewed_at'),
  },
  (t) => [
    index('project_ip_project_id_idx').on(t.projectId),
    // The same address cannot be listed twice in one project
    uniqueIndex('project_ip_project_cidr_idx').on(t.projectId, t.cidr),
    index('project_ip_pending_idx')
      .on(t.status)
      .where(sql`${t.status} = 'pending'`),
  ],
)

// ---------------------------------------------------------------------------
// Relations (used by db.query.* for joined reads)
// ---------------------------------------------------------------------------

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  projects: many(project),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}))

export const projectRelations = relations(project, ({ one, many }) => ({
  user: one(user, { fields: [project.userId], references: [user.id] }),
  apiKeys: many(apiKey),
  ips: many(projectIp),
}))

export const apiKeyRelations = relations(apiKey, ({ one }) => ({
  project: one(project, { fields: [apiKey.projectId], references: [project.id] }),
}))

export const projectIpRelations = relations(projectIp, ({ one }) => ({
  project: one(project, { fields: [projectIp.projectId], references: [project.id] }),
}))
