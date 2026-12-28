import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScorecardForm } from "@/components/scorecard/ScorecardForm";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Bảng chấm điểm · Trading Diary" };

export default async function ScorecardDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const user = await getSessionUser();

  // Quyền xem và sửa do API kiểm tra; layout đã chuyển người chưa đăng nhập sang /login.
  return user && <ScorecardForm sheetId={Number(id)} userId={user.id} />;
}
