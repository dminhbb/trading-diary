import type { Metadata } from "next";
import { ScorecardList } from "@/components/scorecard/ScorecardList";

export const metadata: Metadata = { title: "Bảng chấm điểm · Trading Diary" };

export default function ScorecardPage() {
  return <ScorecardList />;
}
