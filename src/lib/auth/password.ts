// Dùng cả trong ứng dụng và scripts/create-admin-lib.mjs.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

// Chi phí thấp có chủ đích (chủ sản phẩm chốt 2026-12-27, ứng dụng cá nhân): gói Cloudflare Workers miễn phí chỉ cho
// 10 ms CPU mỗi request. Bộ tham số này tốn khoảng 2 ms; bcrypt cost 12 trước đây tốn gần 280 ms.
const COST = 1024;
const BLOCK_SIZE = 8;
const PARALLELISM = 1;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const TEMPORARY_PASSWORD_BYTES = 9; // 12 ký tự base64url

const SCRYPT_HASH = /^scrypt\$(\d+)\$(\d+)\$(\d+)\$([A-Za-z0-9_-]+)\$([A-Za-z0-9_-]+)$/;
const BCRYPT_HASH = /^\$2[aby]\$/;

function deriveKey(password: string, salt: Buffer, cost: number, blockSize: number, parallelism: number) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, KEY_BYTES, { N: cost, r: blockSize, p: parallelism }, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}

/** Trả về `scrypt$N$r$p$salt$key`; tham số nằm trong chuỗi nên đổi chi phí sau này không làm hỏng hash cũ. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt, COST, BLOCK_SIZE, PARALLELISM);
  return ["scrypt", COST, BLOCK_SIZE, PARALLELISM, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  // Hash bcrypt tạo trước đây vẫn dùng được trên máy; Workers gói miễn phí không đủ CPU để kiểm tra nó.
  if (BCRYPT_HASH.test(hash)) return bcrypt.compare(password, hash);

  const match = SCRYPT_HASH.exec(hash);
  if (!match) return false;
  const [, cost, blockSize, parallelism, salt, key] = match;
  const expected = Buffer.from(key, "base64url");
  if (expected.length !== KEY_BYTES) return false;

  const actual = await deriveKey(password, Buffer.from(salt, "base64url"), Number(cost), Number(blockSize), Number(parallelism));
  return timingSafeEqual(actual, expected);
}

/** Hash còn ở dạng cũ, nên thay bằng hash mới khi đã biết mật khẩu đúng. */
export function needsRehash(hash: string): boolean {
  return BCRYPT_HASH.test(hash);
}

export function generateTemporaryPassword(): string {
  return randomBytes(TEMPORARY_PASSWORD_BYTES).toString("base64url");
}
