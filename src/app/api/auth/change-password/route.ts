import { NextResponse } from "next/server";
import { z } from "zod";
import { changePassword } from "@/lib/auth/service";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, requireUser } from "@/lib/http";

const passwords = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(1).max(200),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user, token } = await requireUser(request, { allowPasswordChange: true });
    const input = await readBody(request, passwords);
    await changePassword(getPool(), { userId: user.id, token, ...input });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
