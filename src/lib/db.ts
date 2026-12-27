import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Pool, type PoolClient } from "pg";
import { databaseConfig } from "../../scripts/db-config.mjs";

const MAX_CONNECTIONS = 5;

// Giữ một pool qua các lần hot reload của dev server.
const globalForDb = globalThis as unknown as { pool?: Pool };

/** Kết nối rảnh bị đóng sẽ phát sự kiện `error` trên pool; không ai nghe thì tiến trình coi là lỗi chưa bắt. */
function watchPool(pool: Pool): Pool {
  // Chỉ ghi thông báo: đối tượng lỗi kèm cả thông tin kết nối.
  return pool.on("error", (error) => console.warn(`Kết nối database bị đóng: ${error.message}`));
}

// Pool riêng của từng request trên Workers, khoá theo ExecutionContext của request đó.
const requestPools = new WeakMap<object, Pool>();

/**
 * Cloudflare Workers không cho dùng chung kết nối giữa các request và không nhận chứng chỉ riêng của Supabase, nên
 * ở đó đi qua Hyperdrive (binding trong wrangler.jsonc). Hyperdrive giữ pool thật; ở đây các truy vấn trong một
 * request dùng lại kết nối (bắt tay lại tốn CPU), và Workers tự đóng nó khi request kết thúc.
 */
function getRequestPool(): Pool {
  const { env, ctx } = getCloudflareContext();
  const existing = requestPools.get(ctx);
  if (existing) return existing;

  const { HYPERDRIVE } = env as { HYPERDRIVE?: { connectionString: string } };
  if (!HYPERDRIVE) throw new Error("Thiếu binding HYPERDRIVE (xem wrangler.jsonc).");
  const pool = watchPool(new Pool({ connectionString: HYPERDRIVE.connectionString, max: MAX_CONNECTIONS }));
  requestPools.set(ctx, pool);
  return pool;
}

export function getPool(): Pool {
  if (globalThis.navigator?.userAgent === "Cloudflare-Workers") return getRequestPool();

  if (!globalForDb.pool) {
    const { connectionString, ssl } = databaseConfig();
    globalForDb.pool = watchPool(new Pool({ connectionString, ssl, max: MAX_CONNECTIONS }));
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
