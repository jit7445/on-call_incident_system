import { sql } from "@vercel/postgres"

// Database query wrapper for type safety and consistency
export async function db<T>(query: string, params?: (string | number | boolean | null | Date)[]): Promise<T[]> {
  const result = await sql.query(query, params || [])
  return result.rows as T[]
}

export async function dbOne<T>(query: string, params?: (string | number | boolean | null | Date)[]): Promise<T | null> {
  const results = await db<T>(query, params)
  return results[0] || null
}

export async function dbRun(
  query: string,
  params?: (string | number | boolean | null | Date)[],
): Promise<{ rowCount: number }> {
  return await sql.query(query, params || [])
}
