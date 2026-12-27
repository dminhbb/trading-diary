import type { Metadata } from "next";
import { JournalForm } from "@/components/journal/JournalForm";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Thêm nhật ký · Trading Diary" };

export default async function NewJournalPage() {
  const user = await getSessionUser();

  // Layout đã chuyển người chưa đăng nhập sang /login.
  return user && <JournalForm entryId={null} userId={user.id} />;
}
