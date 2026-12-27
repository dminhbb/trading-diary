import type { Metadata } from "next";
import { JournalList } from "@/components/journal/JournalList";

export const metadata: Metadata = { title: "Nhật ký giao dịch · Trading Diary" };

export default function JournalPage() {
  return <JournalList />;
}
