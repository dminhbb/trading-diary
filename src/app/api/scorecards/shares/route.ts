import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, requireUser } from "@/lib/http";
import { addShare, listSharedOwners, listShares } from "@/lib/scorecard/service";

const newShare = z.strictObject({ viewerId: z.int32().positive() });

/** `viewers`, `users`: phần mình chia sẻ; `owners`: những người chia sẻ cho mình. */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request);
    const db = getPool();
    return NextResponse.json({ ...(await listShares(db, user.id)), owners: await listSharedOwners(db, user.id) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    const { user } = await requireUser(request);
    const { viewerId } = await readBody(request, newShare);
    await addShare(getPool(), user.id, viewerId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
