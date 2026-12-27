import type { Metadata } from "next";
import { NotFoundCard } from "@/components/ui/NotFoundCard";

export const metadata: Metadata = { title: "Không tìm thấy trang · Trading Diary" };

/** URL không khớp trang nào. */
export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center p-4">
      <NotFoundCard />
    </main>
  );
}
