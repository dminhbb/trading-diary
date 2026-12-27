import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { assertSameOrigin, errorResponse, readBody, requireUser } from "@/lib/http";
import { createCatalogItem, listCatalogItems } from "@/lib/journal/catalog-service";

const newItem = z.strictObject({ catalog: z.string().max(30), name: z.string().max(200) });

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireUser(request);
    return NextResponse.json({ items: await listCatalogItems(getPool()) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request, { role: "ADMIN" });
    const { catalog, name } = await readBody(request, newItem);
    return NextResponse.json({ item: await createCatalogItem(getPool(), catalog, name) }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
