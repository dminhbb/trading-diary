import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, readId, requireUser } from "@/lib/http";
import { deleteCatalogItem, updateCatalogItem } from "@/lib/journal/catalog-service";

interface Context {
  params: Promise<{ id: string }>;
}

const patch = z.strictObject({ name: z.string().max(200), isActive: z.boolean() }).partial();

export async function PATCH(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request, { role: "ADMIN" });
    const id = await readId(params);
    const input = await readBody(request, patch);
    return NextResponse.json({ item: await updateCatalogItem(getPool(), id, input) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: Context): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request, { role: "ADMIN" });
    await deleteCatalogItem(getPool(), await readId(params));
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
