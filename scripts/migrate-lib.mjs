import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");

/** `target` là chuỗi kết nối hoặc cấu hình của pg (có thể kèm `ssl`). */
async function withClient(target, work) {
  const client = new pg.Client(typeof target === "string" ? { connectionString: target } : target);
  await client.connect();
  try {
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    return await work(client);
  } finally {
    await client.end();
  }
}

async function inTransaction(client, work) {
  await client.query("BEGIN");
  try {
    await work();
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

/** Chạy mọi migration chưa áp dụng, trả về tên các file vừa chạy. */
export async function migrateUp(target) {
  const files = (await readdir(MIGRATIONS_DIR))
    .filter((name) => name.endsWith(".sql") && !name.endsWith(".down.sql"))
    .sort();

  return withClient(target, async (client) => {
    const { rows } = await client.query("SELECT name FROM schema_migrations");
    const applied = new Set(rows.map((row) => row.name));
    const pending = files.filter((name) => !applied.has(name));

    for (const name of pending) {
      const sql = await readFile(path.join(MIGRATIONS_DIR, name), "utf8");
      await inTransaction(client, async () => {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
      });
    }
    return pending;
  });
}

/** Rollback migration mới nhất, trả về tên file hoặc null nếu không còn gì. */
export async function migrateDown(target) {
  return withClient(target, async (client) => {
    const { rows } = await client.query("SELECT name FROM schema_migrations ORDER BY name DESC LIMIT 1");
    if (rows.length === 0) return null;

    const name = rows[0].name;
    const sql = await readFile(path.join(MIGRATIONS_DIR, name.replace(/\.sql$/, ".down.sql")), "utf8");
    await inTransaction(client, async () => {
      await client.query(sql);
      await client.query("DELETE FROM schema_migrations WHERE name = $1", [name]);
    });
    return name;
  });
}
