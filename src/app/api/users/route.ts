import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES } from "@/lib/auth/rules";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, requireUser } from "@/lib/http";
import { createUser, listUsers } from "@/lib/users/service";

const newUser = z.strictObject({
  username: z.string().max(100),
  fullName: z.string().max(200),
  role: z.enum(ROLES),
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireUser(request, { role: "ADMIN" });
    const query = new URL(request.url).searchParams.get("q") ?? "";
    return NextResponse.json({ users: await listUsers(getPool(), query.slice(0, 100)) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request, { role: "ADMIN" });
    const input = await readBody(request, newUser);
    return NextResponse.json(await createUser(getPool(), input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
