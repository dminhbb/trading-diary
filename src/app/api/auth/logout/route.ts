import { NextResponse } from "next/server";
import { logout } from "@/lib/auth/service";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readSessionToken, setSessionCookie } from "@/lib/http";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const token = readSessionToken(request);
    if (token) await logout(getPool(), token);

    const response = NextResponse.json({ ok: true });
    setSessionCookie(response, "", 0);
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
