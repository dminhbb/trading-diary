import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Trang chủ · Trading Diary" };

// Trang cần đăng nhập luôn chờ đọc session ở server, nên không kiểm tra "instant navigation".
export const instant = false;

export default async function HomePage() {
  const user = await getSessionUser();

  return (
    <>
      <PageHeader title="Trang chủ" />
      <div className="card p-5">
        <p>Xin chào {user?.fullName}.</p>
        <p className="mt-1 text-muted">Nhật ký giao dịch sẽ xuất hiện ở đây.</p>
      </div>
    </>
  );
}
