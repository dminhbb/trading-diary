import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, requireUser } from "@/lib/http";
import { emptyTrash, listTrash } from "@/lib/journal/service";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request);
    return NextResponse.json({ entries: await listTrash(getPool(), user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    return NextResponse.json({ deleted: await emptyTrash(getPool(), user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}
