// Không import gì trong file này: nó được dùng ở cả client, server và scripts/create-admin.mjs.

export const ROLES = ["ADMIN", "USER"] as const;
export type Role = (typeof ROLES)[number];

export const USERNAME_PATTERN = /^[A-Za-z0-9]{3,32}$/;
export const USERNAME_HINT = "Username dài 3–32 ký tự, chỉ gồm a-z, A-Z, 0-9.";

export const PASSWORD_MIN_BYTES = 8;
/** Giới hạn 72 byte giữ theo bcrypt, vì mật khẩu cũ đã hash bằng bcrypt (bỏ qua phần sau byte này). */
export const PASSWORD_MAX_BYTES = 72;
export const PASSWORD_HINT = "Mật khẩu dài từ 8 đến 72 ký tự (chữ có dấu tính nhiều hơn một).";

export const FULL_NAME_MAX_LENGTH = 100;

export function validateUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value);
}

export function validatePassword(value: string): boolean {
  const bytes = new TextEncoder().encode(value).length;
  return bytes >= PASSWORD_MIN_BYTES && bytes <= PASSWORD_MAX_BYTES;
}
