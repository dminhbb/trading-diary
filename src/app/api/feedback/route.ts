import { NextResponse } from "next/server";
import { z } from "zod";
import { getPool } from "@/lib/db";
import { createFeedback, listFeedback } from "@/lib/feedback/service";
import { assertSameOrigin, errorResponse, readBody, requireUser } from "@/lib/http";

// Giới hạn rộng ở đây, service mới là nơi kiểm tra độ dài và báo lỗi dễ hiểu.
const newFeedback = z.strictObject({ content: z.string().max(5000) });

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireUser(request, { role: "ADMIN" });
    return NextResponse.json({ items: await listFeedback(getPool()) });
  } catch (error) {
    return errorResponse(error);
  }
}

/** Mọi user đã đăng nhập đều gửi được. */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertSameOrigin(request);
    await requireUser(request);
    const { content } = await readBody(request, newFeedback);
    return NextResponse.json(await createFeedback(getPool(), content), { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
