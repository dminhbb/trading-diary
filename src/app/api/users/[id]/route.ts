import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES } from "@/lib/auth/rules";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, readId, requireUser } from "@/lib/http";
import { deleteUser, updateUser } from "@/lib/users/service";

interface Context {
  params: Promise<{ id: string }>;
}

const patch = z
  .strictObject({
    username: z.string().max(100),
    fullName: z.string().max(200),
    role: z.enum(ROLES),
    isActive: z.boolean(),
  })
  .partial();

export async function PATCH(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request, { role: "ADMIN" });
    const id = await readId(params, "Không tìm thấy user.");
    const input = await readBody(request, patch);
    return NextResponse.json({ user: await updateUser(getPool(), user.id, id, input) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request, { role: "ADMIN" });
    await deleteUser(getPool(), user.id, await readId(params, "Không tìm thấy user."));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
