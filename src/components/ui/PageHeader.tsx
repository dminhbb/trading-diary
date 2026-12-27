import type { ReactNode } from "react";

/** Đầu trang dùng chung: tiêu đề bên trái, nút chức năng của trang bên phải. */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <header className="mb-4 flex min-h-[38px] flex-wrap items-center justify-between gap-3">
      <h1 className="text-lg font-bold">{title}</h1>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
