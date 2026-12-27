import { Pool, type PoolClient } from "pg";

const MAX_CONNECTIONS = 5;

// Giữ một pool qua các lần hot reload của dev server.
const globalForDb = globalThis as unknown as { pool?: Pool };

export function getPool(): Pool {
  if (!globalForDb.pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error("Thiếu biến môi trường DATABASE_URL.");
    globalForDb.pool = new Pool({ connectionString, max: MAX_CONNECTIONS });
  }
  return globalForDb.pool;
}

export async function withTransaction<T>(db: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
