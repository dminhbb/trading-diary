import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JournalForm } from "@/components/journal/JournalForm";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sửa nhật ký · Trading Diary" };

export default async function EditJournalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const user = await getSessionUser();

  // Quyền xem và sửa do API kiểm tra; layout đã chuyển người chưa đăng nhập sang /login.
  return user && <JournalForm entryId={Number(id)} userId={user.id} />;
}
