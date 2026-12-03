import { Pool } from 'pg'

const globalForDb = globalThis as unknown as { pool?: Pool }

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL

  if (!connectionString) throw new Error('DATABASE_URL não está definida')

  globalForDb.pool ??= new Pool({ connectionString })

  return globalForDb.pool
}
