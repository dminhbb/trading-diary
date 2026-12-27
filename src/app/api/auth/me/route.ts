import { NextResponse } from "next/server";
import { AppError } from "@/lib/errors";
import { errorResponse, requireUser } from "@/lib/http";

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const { user } = await requireUser(request, { allowPasswordChange: true });
    return NextResponse.json({ authenticated: true, user });
  } catch (error) {
    if (error instanceof AppError && error.status === 401) {
      return NextResponse.json({ authenticated: false, error: error.message }, { status: 401 });
    }
    return errorResponse(error);
  }
}
