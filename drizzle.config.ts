import { config } from 'dotenv'
import { defineConfig } from 'drizzle-kit'

config({ path: ['.env', '.env.local'], quiet: true })

export default defineConfig({
  out: './drizzle',
  schema: './src/db/schema.ts',
  dialect: 'postgresql',
  // Only manage our own "platform" schema. The gateway's tables in "public"
  // are never touched.
  schemaFilter: ['platform'],
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
})
