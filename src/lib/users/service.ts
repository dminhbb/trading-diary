import type { Pool, PoolClient } from "pg";
import { generateTemporaryPassword, hashPassword } from "@/lib/auth/password";
import { FULL_NAME_MAX_LENGTH, type Role, USERNAME_HINT, validateUsername } from "@/lib/auth/rules";
import { type AuthUser, type AuthUserRow, toAuthUser, USER_COLUMNS } from "@/lib/auth/user";
import { withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";

const UNIQUE_VIOLATION = "23505";

export interface NewUser {
  username: string;
  fullName: string;
  role: Role;
}

export interface UserPatch {
  username?: string;
  fullName?: string;
  role?: Role;
  isActive?: boolean;
}

function checkUsername(value: string): string {
  if (!validateUsername(value)) throw new AppError("INVALID_USERNAME", 400, USERNAME_HINT);
  return value;
}

function checkFullName(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > FULL_NAME_MAX_LENGTH) {
    throw new AppError("INVALID_FULL_NAME", 400, `Họ tên dài 1–${FULL_NAME_MAX_LENGTH} ký tự.`);
  }
  return trimmed;
}

function rethrowDuplicate(error: unknown): never {
  if (typeof error === "object" && error !== null && "code" in error && error.code === UNIQUE_VIOLATION) {
    throw new AppError("USERNAME_TAKEN", 409, "Username đã tồn tại.");
  }
  throw error;
}

function notFound(): AppError {
  return new AppError("NOT_FOUND", 404, "Không tìm thấy user.");
}

function selfForbidden(): AppError {
  return new AppError("SELF_FORBIDDEN", 400, "Không thể thực hiện thao tác này trên tài khoản của chính bạn.");
}

/**
 * Khoá các dòng admin đang hoạt động trong transaction rồi kiểm tra người thao tác vẫn là admin.
 * Nhờ vậy hai admin không thể hạ quyền hay xoá nhau cùng lúc để hệ thống hết admin.
 */
async function asActingAdmin<T>(db: Pool, actorId: number, work: (client: PoolClient) => Promise<T>): Promise<T> {
  return withTransaction(db, async (client) => {
    const { rows } = await client.query<{ id: number }>(
      "SELECT id FROM users WHERE role = 'ADMIN' AND is_active ORDER BY id FOR UPDATE",
    );
    if (!rows.some((row) => row.id === actorId)) {
      throw new AppError("FORBIDDEN", 403, "Bạn không có quyền thực hiện thao tác này.");
    }
    return work(client);
  });
}

export async function listUsers(db: Pool, query = ""): Promise<AuthUser[]> {
  const pattern = `%${query.trim().replace(/[\\%_]/g, "\\$&")}%`;
  const { rows } = await db.query<AuthUserRow>(
    `SELECT ${USER_COLUMNS} FROM users
     WHERE username ILIKE $1 OR full_name ILIKE $1
     ORDER BY lower(username)`,
    [pattern],
  );
  return rows.map(toAuthUser);
}

export async function createUser(db: Pool, input: NewUser): Promise<{ user: AuthUser; temporaryPassword: string }> {
  const username = checkUsername(input.username);
  const fullName = checkFullName(input.fullName);
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  try {
    const { rows } = await db.query<AuthUserRow>(
      `INSERT INTO users (username, full_name, password_hash, role, must_change_password)
       VALUES ($1, $2, $3, $4, true) RETURNING ${USER_COLUMNS}`,
      [username, fullName, passwordHash, input.role],
    );
    return { user: toAuthUser(rows[0]), temporaryPassword };
  } catch (error) {
    rethrowDuplicate(error);
  }
}

export async function updateUser(db: Pool, actorId: number, id: number, patch: UserPatch): Promise<AuthUser> {
  const username = patch.username === undefined ? null : checkUsername(patch.username);
  const fullName = patch.fullName === undefined ? null : checkFullName(patch.fullName);
  if (id === actorId && (patch.isActive === false || (patch.role !== undefined && patch.role !== "ADMIN"))) {
    throw selfForbidden();
  }

  return asActingAdmin(db, actorId, async (client) => {
    try {
      const { rows } = await client.query<AuthUserRow>(
        `UPDATE users SET
           username = COALESCE($2, username),
           full_name = COALESCE($3, full_name),
           role = COALESCE($4, role),
           is_active = COALESCE($5, is_active),
           failed_login_count = CASE WHEN $5 THEN 0 ELSE failed_login_count END,
           locked_until = CASE WHEN $5 THEN NULL ELSE locked_until END,
           updated_at = now()
         WHERE id = $1 RETURNING ${USER_COLUMNS}`,
        [id, username, fullName, patch.role ?? null, patch.isActive ?? null],
      );
      if (rows.length === 0) throw notFound();
      if (patch.isActive === false) await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
      return toAuthUser(rows[0]);
    } catch (error) {
      rethrowDuplicate(error);
    }
  });
}

export async function deleteUser(db: Pool, actorId: number, id: number): Promise<void> {
  if (id === actorId) throw selfForbidden();

  await asActingAdmin(db, actorId, async (client) => {
    const result = await client.query("DELETE FROM users WHERE id = $1", [id]);
    if (result.rowCount === 0) throw notFound();
  });
}

export async function resetPassword(db: Pool, actorId: number, id: number): Promise<{ temporaryPassword: string }> {
  if (id === actorId) throw selfForbidden();

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);

  await asActingAdmin(db, actorId, async (client) => {
    const { rows } = await client.query<{ username: string }>(
      `UPDATE users SET password_hash = $2, must_change_password = true,
         failed_login_count = 0, locked_until = NULL, updated_at = now()
       WHERE id = $1 RETURNING username`,
      [id, passwordHash],
    );
    if (rows.length === 0) throw notFound();
    await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
    await client.query(
      "INSERT INTO audit_logs (action, actor_id, target_id, target_username) VALUES ('RESET_PASSWORD', $1, $2, $3)",
      [actorId, id, rows[0].username],
    );
  });

  return { temporaryPassword };
}
