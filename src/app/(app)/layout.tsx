import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { DialogHost } from "@/components/ui/dialogs";
import { getSessionUser } from "@/lib/session";

// Trang cần đăng nhập luôn chờ đọc session ở server, nên không kiểm tra "instant navigation".
export const instant = false;

/** Khung cho các trang cần đăng nhập. */
async function AuthedShell({ children }: { children: ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");

  return (
    <div className="flex min-h-screen">
      <a
        href="#main"
        className="sr-only rounded-lg bg-accent px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Bỏ qua menu
      </a>
      <Sidebar user={user} />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 pt-16 outline-none lg:p-6">
        {children}
      </main>
      <DialogHost />
    </div>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Đang tải…</p>}>
      <AuthedShell>{children}</AuthedShell>
    </Suspense>
  );
}
