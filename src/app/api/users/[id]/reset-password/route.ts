import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readUserId, requireUser } from "@/lib/http";
import { resetPassword } from "@/lib/users/service";

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request, { role: "ADMIN" });
    return NextResponse.json(await resetPassword(getPool(), user.id, await readUserId(params)));
  } catch (error) {
    return errorResponse(error);
  }
}
