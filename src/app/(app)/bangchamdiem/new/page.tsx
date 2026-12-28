import type { Metadata } from "next";
import { ScorecardForm } from "@/components/scorecard/ScorecardForm";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Bảng chấm điểm · Trading Diary" };

export default async function NewScorecardPage() {
  const user = await getSessionUser();

  // Layout đã chuyển người chưa đăng nhập sang /login.
  return user && <ScorecardForm sheetId={null} userId={user.id} />;
}
