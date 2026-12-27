import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { UserManagement } from "@/components/users/UserManagement";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Quản lý user · Trading Diary" };

// Trang cần đăng nhập luôn chờ đọc session ở server, nên không kiểm tra "instant navigation".
export const instant = false;

export default async function UserManagementPage() {
  const user = await getSessionUser();

  if (user?.role !== "ADMIN") {
    return (
      <>
        <PageHeader title="Không có quyền truy cập" />
        <p role="alert" className="card p-5">
          Trang này chỉ dành cho Admin.
        </p>
      </>
    );
  }

  return <UserManagement currentUserId={user.id} />;
}
