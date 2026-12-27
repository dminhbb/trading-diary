import type { Metadata } from "next";
import { TrashList } from "@/components/journal/TrashList";

export const metadata: Metadata = { title: "Thùng rác · Trading Diary" };

export default function TrashPage() {
  return <TrashList />;
}
