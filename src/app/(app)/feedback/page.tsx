import type { Metadata } from "next";
import { FeedbackManagement } from "@/components/feedback/FeedbackManagement";
import { FeedbackSubmit } from "@/components/feedback/FeedbackSubmit";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Góp ý kiến · Trading Diary" };

export default async function FeedbackPage() {
  const user = await getSessionUser();

  // Quyền xem, sửa, xoá do API kiểm tra lại.
  return user?.role === "ADMIN" ? <FeedbackManagement /> : <FeedbackSubmit />;
}
