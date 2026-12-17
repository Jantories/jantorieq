import 'server-only'

import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForPostgres = globalThis as typeof globalThis & {
  ticketPool?: Pool
}

export const pool =
  globalForPostgres.ticketPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPostgres.ticketPool = pool
}

export const db = drizzle(pool, { schema })
