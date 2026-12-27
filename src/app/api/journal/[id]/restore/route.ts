import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readId, requireUser } from "@/lib/http";
import { restoreEntry } from "@/lib/journal/service";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    await restoreEntry(getPool(), user.id, await readId(params));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
