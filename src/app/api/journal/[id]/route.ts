import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, readId, requireUser } from "@/lib/http";
import { journalInput } from "@/lib/journal/input-schema";
import { getEntry, trashEntry, updateEntry } from "@/lib/journal/service";

interface Context {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request);
    return NextResponse.json({ entry: await getEntry(getPool(), user.id, await readId(params)) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    const id = await readId(params);
    await updateEntry(getPool(), user.id, id, await readBody(request, journalInput));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    await trashEntry(getPool(), user.id, await readId(params));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
