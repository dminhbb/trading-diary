import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import type { z } from "zod";
import type { Role } from "@/lib/auth/rules";
import { getUserByToken } from "@/lib/auth/service";
import type { AuthUser } from "@/lib/auth/user";
import { getPool } from "@/lib/db";
import { AppError } from "@/lib/errors";

export const SESSION_COOKIE = "td_session";
const MAX_ID = 2_147_483_647;

export function readSessionToken(request: Request): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, ...value] = part.trim().split("=");
    if (name === SESSION_COOKIE) return value.join("=") || null;
  }
  return null;
}

export function setSessionCookie(response: NextResponse, token: string, maxAgeSeconds: number): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  });
}

/** Chống CSRF: request thay đổi dữ liệu phải đến từ chính ứng dụng. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (origin === null) return; // Không phải trình duyệt nên không mang cookie của người dùng.

  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (!URL.canParse(origin) || new URL(origin).host !== host) {
    throw new AppError("BAD_ORIGIN", 403, "Request bị từ chối.");
  }
}

export async function requireUser(
  request: Request,
  options: { role?: Role; allowPasswordChange?: boolean } = {},
): Promise<{ user: AuthUser; token: string }> {
  const token = readSessionToken(request);
  const user = token ? await getUserByToken(getPool(), token) : null;
  if (!token || !user) throw new AppError("UNAUTHENTICATED", 401, "Chưa đăng nhập.");

  if (user.mustChangePassword && !options.allowPasswordChange) {
    throw new AppError("PASSWORD_CHANGE_REQUIRED", 403, "Bạn cần đổi mật khẩu trước khi tiếp tục.");
  }
  if (options.role && user.role !== options.role) {
    throw new AppError("FORBIDDEN", 403, "Bạn không có quyền thực hiện thao tác này.");
  }
  return { user, token };
}

export async function readBody<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  const parsed = schema.safeParse(await request.json().catch(() => undefined));
  if (!parsed.success) throw new AppError("INVALID_BODY", 400, "Dữ liệu gửi lên không hợp lệ.");
  return parsed.data;
}

/** Đọc id dương từ URL; giá trị sai coi như không có. */
export function parseId(value: string, notFoundMessage = "Không tìm thấy."): number {
  const id = /^\d+$/.test(value) ? Number(value) : 0;
  if (id < 1 || id > MAX_ID) throw new AppError("NOT_FOUND", 404, notFoundMessage);
  return id;
}

export async function readId(params: Promise<{ id: string }>, notFoundMessage?: string): Promise<number> {
  return parseId((await params).id, notFoundMessage);
}

/** Đổi AppError thành phản hồi JSON; lỗi khác chỉ ghi log ở server, không lộ chi tiết cho client. */
export function errorResponse(error: unknown): NextResponse {
  unstable_rethrow(error); // tín hiệu điều khiển của Next.js (vd. dừng prerender) không phải lỗi
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Lỗi hệ thống. Vui lòng thử lại.", code: "INTERNAL" }, { status: 500 });
}
