import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as schema from './schema.js'

function connect() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is required. Configure the Supabase PostgreSQL connection string in the server environment.')
  }

  const client = postgres(connectionString, {
    max: 5,
    prepare: false,
    ssl: 'require',
  })

  return drizzle(client, { schema })
}

let database: ReturnType<typeof connect> | undefined

export function getDb() {
  database ??= connect()
  return database
}
