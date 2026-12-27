import { NextResponse } from "next/server";
import { z } from "zod";
import { createFailureLimiter } from "@/lib/auth/limiter";
import { login, REMEMBERED_SESSION_HOURS, SESSION_HOURS } from "@/lib/auth/service";
import { getPool } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { assertSameOrigin, errorResponse, readBody, setSessionCookie } from "@/lib/http";

const credentials = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(200),
  remember: z.boolean().default(false),
});

const clientFailures = createFailureLimiter({ max: 20, windowMs: 15 * 60 * 1000 });
const COUNTED_FAILURES = new Set(["UNKNOWN_USERNAME", "WRONG_PASSWORD"]);

export async function POST(request: Request): Promise<NextResponse> {
  const client = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  try {
    assertSameOrigin(request);
    if (clientFailures.isBlocked(client)) {
      throw new AppError("TOO_MANY_ATTEMPTS", 429, "Sai quá nhiều lần. Thử lại sau 15 phút.");
    }

    const input = await readBody(request, credentials);
    const { token, user } = await login(getPool(), input);

    const response = NextResponse.json({ user });
    setSessionCookie(response, token, (input.remember ? REMEMBERED_SESSION_HOURS : SESSION_HOURS) * 3600);
    return response;
  } catch (error) {
    if (error instanceof AppError && COUNTED_FAILURES.has(error.code)) clientFailures.recordFailure(client);
    return errorResponse(error);
  }
}
