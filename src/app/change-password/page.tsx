import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { AppLogo } from "@/components/ui/AppLogo";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Đổi mật khẩu · Trading Diary" };

async function ChangePassword() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <>
      {user.mustChangePassword && <p className="mb-4">Bạn cần đổi mật khẩu tạm trước khi tiếp tục.</p>}
      <ChangePasswordForm required={user.mustChangePassword} />
    </>
  );
}

export default function ChangePasswordPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 place-items-center p-4">
      <div className="card w-full max-w-sm p-6">
        <AppLogo size={40} className="mb-2 text-accent" />
        <h1 className="mb-4 text-lg font-bold">Đổi mật khẩu</h1>
        <Suspense fallback={<p className="text-muted">Đang tải…</p>}>
          <ChangePassword />
        </Suspense>
      </div>
    </main>
  );
}
