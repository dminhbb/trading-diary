"use client";

import { type ReactNode, useEffect, useRef } from "react";

interface ModalProps {
  onClose: () => void;
  children: ReactNode;
  labelledBy: string;
  describedBy?: string;
  role?: "dialog" | "alertdialog";
  /** Popup rộng cho nội dung nhiều cột. */
  wide?: boolean;
}

/**
 * Khung nền của mọi popup; không dùng trực tiếp mà qua ContentPopup hoặc MessagePopup. Dùng <dialog> gốc của
 * trình duyệt nên có sẵn: giữ focus trong popup, Escape chỉ đóng popup trên cùng, và chỉ đặt focus lúc mở.
 */
export function Modal({ onClose, children, labelledBy, describedBy, role = "dialog", wide }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // autoFocus của React chạy trước khi dialog mở nên không có tác dụng; đặt focus ở đây, chỉ một lần.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className={`m-auto max-h-[calc(100dvh-2rem)] ${
        wide ? "w-[min(56rem,calc(100vw-2rem))]" : "w-[min(28rem,calc(100vw-2rem))]"
      } flex-col rounded-2xl bg-panel p-0 text-ink shadow-2xl open:flex`}
    >
      {children}
    </dialog>
  );
}
