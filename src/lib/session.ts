import { cache } from "react";
import { cookies } from "next/headers";
import { getUserByToken } from "@/lib/auth/service";
import type { AuthUser } from "@/lib/auth/user";
import { getPool } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/http";

/** User hiện tại cho server component. Phải được gọi bên trong <Suspense> (Cache Components). */
export const getSessionUser = cache(async (): Promise<AuthUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? getUserByToken(getPool(), token) : null;
});
