import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { deleteFeedback, updateFeedback } from "@/lib/feedback/service";
import { assertSameOrigin, errorResponse, readBody, readId, requireUser } from "@/lib/http";

interface Context {
  params: Promise<{ id: string }>;
}

const changes = z.strictObject({ content: z.string().max(5000), status: z.string().max(30) }).partial();

export async function PATCH(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request, { role: "ADMIN" });
    const id = await readId(params);
    const input = await readBody(request, changes);
    return NextResponse.json({ item: await updateFeedback(getPool(), id, input) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request, { role: "ADMIN" });
    await deleteFeedback(getPool(), await readId(params));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
