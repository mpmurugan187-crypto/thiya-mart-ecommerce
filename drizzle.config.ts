import { defineConfig } from 'drizzle-kit'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required to generate or apply Supabase database migrations.')
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './db/schema.ts',
  out: './supabase/migrations',
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
})
