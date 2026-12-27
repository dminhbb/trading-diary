import { createHash, randomBytes } from "node:crypto";
import type { Pool } from "pg";
import { withTransaction } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { hashPassword, needsRehash, verifyPassword } from "./password";
import { PASSWORD_HINT, validatePassword } from "./rules";
import { type AuthUser, type AuthUserRow, toAuthUser, USER_COLUMNS } from "./user";

export const SESSION_HOURS = 2;
export const REMEMBERED_SESSION_HOURS = 99;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const SESSION_TOKEN_BYTES = 32;

interface Credentials {
  username: string;
  password: string;
  remember: boolean;
}

export interface LoginResult {
  token: string;
  expiresAt: Date;
  user: AuthUser;
}

export interface PasswordChange {
  userId: number;
  token: string;
  currentPassword: string;
  newPassword: string;
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * So mật khẩu, có đếm số lần thử. Lượt thử được ghi trước khi so hash trong một câu UPDATE nguyên tử,
 * nên gửi nhiều request song song cũng không thử được quá MAX_FAILED_ATTEMPTS mật khẩu.
 */
async function checkPassword(db: Pool, userId: number, password: string, wrongStatus: number): Promise<string> {
  const { rows } = await db.query<{ password_hash: string }>(
    `UPDATE users SET
       failed_login_count = CASE WHEN locked_until IS NULL THEN failed_login_count + 1 ELSE 1 END,
       locked_until = CASE WHEN locked_until IS NULL AND failed_login_count + 1 >= $2
                           THEN now() + make_interval(mins => $3) END
     WHERE id = $1 AND (locked_until IS NULL OR locked_until <= now())
     RETURNING password_hash`,
    [userId, MAX_FAILED_ATTEMPTS, LOCK_MINUTES],
  );
  if (rows.length === 0) {
    throw new AppError("LOCKED", 429, `Sai quá nhiều lần. Thử lại sau ${LOCK_MINUTES} phút.`);
  }

  const { password_hash: passwordHash } = rows[0];
  if (!(await verifyPassword(password, passwordHash))) {
    throw new AppError("WRONG_PASSWORD", wrongStatus, "Sai mật khẩu.");
  }

  await db.query("UPDATE users SET failed_login_count = 0, locked_until = NULL WHERE id = $1", [userId]);
  return passwordHash;
}

export async function login(db: Pool, { username, password, remember }: Credentials): Promise<LoginResult> {
  const found = await db.query<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1)", [username]);
  if (found.rows.length === 0) throw new AppError("UNKNOWN_USERNAME", 401, "Sai username.");

  const userId = found.rows[0].id;
  const passwordHash = await checkPassword(db, userId, password, 401);

  const token = randomBytes(SESSION_TOKEN_BYTES).toString("base64url");
  // Chỉ tạo session nếu user còn active và mật khẩu chưa bị đổi trong lúc đang so hash.
  const session = await db.query<{ expires_at: Date }>(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     SELECT $1, id, now() + make_interval(hours => $2) FROM users
     WHERE id = $3 AND is_active AND password_hash = $4
     RETURNING expires_at`,
    [hashToken(token), remember ? REMEMBERED_SESSION_HOURS : SESSION_HOURS, userId, passwordHash],
  );
  if (session.rows.length === 0) {
    throw new AppError("INACTIVE", 403, "Tài khoản đang bị khoá. Liên hệ Admin.");
  }

  if (needsRehash(passwordHash)) {
    // Chỉ thay khi hash chưa bị ai đổi trong lúc này.
    await db.query("UPDATE users SET password_hash = $1 WHERE id = $2 AND password_hash = $3", [
      await hashPassword(password),
      userId,
      passwordHash,
    ]);
  }

  await db.query("DELETE FROM sessions WHERE user_id = $1 AND expires_at <= now()", [userId]);
  const updated = await db.query<AuthUserRow>(
    `UPDATE users SET last_login_at = now() WHERE id = $1 RETURNING ${USER_COLUMNS}`,
    [userId],
  );

  return { token, expiresAt: session.rows[0].expires_at, user: toAuthUser(updated.rows[0]) };
}

export async function getUserByToken(db: Pool, token: string): Promise<AuthUser | null> {
  const { rows } = await db.query<AuthUserRow>(
    `SELECT ${USER_COLUMNS} FROM sessions JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > now() AND users.is_active`,
    [hashToken(token)],
  );
  return rows.length > 0 ? toAuthUser(rows[0]) : null;
}

export async function logout(db: Pool, token: string): Promise<void> {
  await db.query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}

export async function changePassword(db: Pool, change: PasswordChange): Promise<void> {
  const { userId, token, currentPassword, newPassword } = change;
  if (!validatePassword(newPassword)) throw new AppError("INVALID_PASSWORD", 400, PASSWORD_HINT);

  const oldHash = await checkPassword(db, userId, currentPassword, 400);
  if (currentPassword === newPassword) {
    throw new AppError("SAME_PASSWORD", 400, "Mật khẩu mới phải khác mật khẩu hiện tại.");
  }

  const newHash = await hashPassword(newPassword);
  await withTransaction(db, async (client) => {
    const result = await client.query(
      `UPDATE users SET password_hash = $1, must_change_password = false, updated_at = now()
       WHERE id = $2 AND password_hash = $3`,
      [newHash, userId, oldHash],
    );
    if (result.rowCount === 0) {
      throw new AppError("CONFLICT", 409, "Mật khẩu vừa được thay đổi. Hãy thử lại.");
    }
    await client.query("DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2", [userId, hashToken(token)]);
  });
}
