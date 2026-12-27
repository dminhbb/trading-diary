import { hashPassword } from "../src/lib/auth/password.ts";
import {
  PASSWORD_HINT,
  USERNAME_HINT,
  validatePassword,
  validateUsername,
} from "../src/lib/auth/rules.ts";

const UNIQUE_VIOLATION = "23505";

/** Tạo tài khoản ADMIN. Dùng cho admin đầu tiên, khi chưa ai đăng nhập được để tạo user. */
export async function createAdmin(db, { username, password }) {
  if (!validateUsername(username)) throw new Error(USERNAME_HINT);
  if (!validatePassword(password)) throw new Error(PASSWORD_HINT);

  const passwordHash = await hashPassword(password);
  try {
    await db.query(
      "INSERT INTO users (username, full_name, password_hash, role) VALUES ($1, $1, $2, 'ADMIN')",
      [username, passwordHash],
    );
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) throw new Error(`Username "${username}" đã tồn tại.`);
    throw error;
  }
}
