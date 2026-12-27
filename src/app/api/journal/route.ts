import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, parseId, readBody, requireUser } from "@/lib/http";
import { journalInput } from "@/lib/journal/input-schema";
import { createEntry, listEntries } from "@/lib/journal/service";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request);
    const owner = new URL(request.url).searchParams.get("owner");
    const ownerId = owner === null ? user.id : parseId(owner);
    return NextResponse.json({ entries: await listEntries(getPool(), user.id, ownerId) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    const input = await readBody(request, journalInput);
    return NextResponse.json(await createEntry(getPool(), user.id, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
