import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, readId, requireUser } from "@/lib/http";
import { sheetInput } from "@/lib/scorecard/input-schema";
import { getSheet, updateSheet } from "@/lib/scorecard/service";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request);
    return NextResponse.json({ sheet: await getSheet(getPool(), user.id, await readId(params)) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    const id = await readId(params);
    await updateSheet(getPool(), user.id, id, await readBody(request, sheetInput));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
