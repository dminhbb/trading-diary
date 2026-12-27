// Chọn database theo DB_MODE. Dùng chung cho ứng dụng (src/lib/db.ts) và các script.
import { readFileSync } from "node:fs";

const MODES = ["local", "supabase"];
// pg lấy các tham số này trong URL đè lên tuỳ chọn `ssl`, làm mất việc kiểm chứng chứng chỉ.
const SSL_PARAMS = ["ssl", "sslmode", "sslrootcert", "sslcert", "sslkey", "uselibpqcompat"];
const PASSWORD_PLACEHOLDER = "YOUR-PASSWORD";

function required(env, name) {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Thiếu biến môi trường ${name} (xem .env.example).`);
  return value;
}

function supabaseUrl(env) {
  const raw = required(env, "SUPABASE_DATABASE_URL");
  let url;
  try {
    url = new URL(raw);
  } catch {
    // Không kèm lỗi gốc: nó chứa nguyên chuỗi kết nối, có thể có mật khẩu.
    throw new Error("SUPABASE_DATABASE_URL không phải URL hợp lệ (xem .env.example).");
  }

  const password = env.SUPABASE_DB_PASSWORD;
  if (password) url.password = encodeURIComponent(password);
  if (!url.password || url.password.includes(PASSWORD_PLACEHOLDER)) {
    throw new Error("Chưa có mật khẩu database: đặt SUPABASE_DB_PASSWORD (xem .env.example).");
  }

  for (const name of SSL_PARAMS) url.searchParams.delete(name);
  return url.toString();
}

function supabaseCertificate(env) {
  const file = required(env, "SUPABASE_CA_CERT");
  try {
    return readFileSync(/* turbopackIgnore: true */ file, "utf8");
  } catch {
    throw new Error(`Không đọc được chứng chỉ SUPABASE_CA_CERT: ${file}`);
  }
}

/**
 * Cấu hình kết nối theo DB_MODE (`local` mặc định, hoặc `supabase`).
 *
 * @param {Record<string, string | undefined>} [env]
 * @returns {{ mode: "local" | "supabase", connectionString: string, ssl?: { ca: string, rejectUnauthorized: boolean } }}
 */
export function databaseConfig(env = process.env) {
  const mode = env.DB_MODE?.trim().toLowerCase() || "local";
  if (!MODES.includes(mode)) throw new Error(`DB_MODE phải là local hoặc supabase, không phải "${mode}".`);

  if (mode === "local") return { mode, connectionString: required(env, "LOCAL_DATABASE_URL") };

  return {
    mode: "supabase",
    connectionString: supabaseUrl(env),
    ssl: { ca: supabaseCertificate(env), rejectUnauthorized: true },
  };
}
