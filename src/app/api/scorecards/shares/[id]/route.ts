import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readId, requireUser } from "@/lib/http";
import { removeShare } from "@/lib/scorecard/service";

/** `id` là user đang được mình chia sẻ. */
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    await removeShare(getPool(), user.id, await readId(params));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
