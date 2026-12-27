import { Pool } from "pg";
import { hashPassword } from "@/lib/auth/password";
import type { Role } from "@/lib/auth/rules";
import { testDatabaseUrl } from "./test-database-url";

export const DEFAULT_PASSWORD = "correct-horse-1";

export function createTestPool(): Pool {
  return new Pool({ connectionString: testDatabaseUrl(), max: 10 });
}

export async function resetDatabase(db: Pool): Promise<void> {
  await db.query("TRUNCATE audit_logs, sessions, users RESTART IDENTITY CASCADE");
}

interface SeedUser {
  username: string;
  role?: Role;
  password?: string;
  fullName?: string;
  isActive?: boolean;
  mustChangePassword?: boolean;
}

export async function insertUser(db: Pool, seed: SeedUser): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    `INSERT INTO users (username, full_name, password_hash, role, is_active, must_change_password)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [
      seed.username,
      seed.fullName ?? seed.username,
      await hashPassword(seed.password ?? DEFAULT_PASSWORD),
      seed.role ?? "USER",
      seed.isActive ?? true,
      seed.mustChangePassword ?? false,
    ],
  );
  return rows[0].id;
}
