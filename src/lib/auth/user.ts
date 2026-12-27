import type { Role } from "./rules";

/** User trả cho client: không bao giờ chứa mật khẩu hay hash. */
export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthUserRow {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  must_change_password: boolean;
  last_login_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export const USER_COLUMNS = [
  "id",
  "username",
  "full_name",
  "role",
  "is_active",
  "must_change_password",
  "last_login_at",
  "created_at",
  "updated_at",
]
  .map((column) => `users.${column}`)
  .join(", ");

export function toAuthUser(row: AuthUserRow): AuthUser {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    isActive: row.is_active,
    mustChangePassword: row.must_change_password,
    lastLoginAt: row.last_login_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
