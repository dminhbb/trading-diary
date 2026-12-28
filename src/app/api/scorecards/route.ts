import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, parseId, readBody, requireUser } from "@/lib/http";
import { sheetInput } from "@/lib/scorecard/input-schema";
import { createSheet, listSheets } from "@/lib/scorecard/service";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request);
    const owner = new URL(request.url).searchParams.get("owner");
    const sheets = await listSheets(getPool(), user.id, owner === null ? user.id : parseId(owner));
    return NextResponse.json({ sheets });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    const input = await readBody(request, sheetInput);
    return NextResponse.json(await createSheet(getPool(), user.id, input), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
