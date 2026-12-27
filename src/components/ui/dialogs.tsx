"use client";

import { useSyncExternalStore } from "react";
import { MessagePopup } from "./MessagePopup";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
}

interface PendingDialog extends ConfirmOptions {
  /** null = chỉ thông báo, có một nút. */
  cancelLabel: string | null;
  resolve: (confirmed: boolean) => void;
}

let pending: PendingDialog | null = null;
const listeners = new Set<() => void>();

function setPending(next: PendingDialog | null): void {
  pending = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function open(options: ConfirmOptions, cancelLabel: string | null): Promise<boolean> {
  pending?.resolve(false);
  return new Promise((resolve) => setPending({ ...options, cancelLabel, resolve }));
}

/** Thay cho confirm() của trình duyệt. Cần <DialogHost /> được gắn một lần trong layout. */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return open(options, "Hủy");
}

/** Thay cho alert() của trình duyệt. */
export async function alertDialog(options: { title: string; message: string }): Promise<void> {
  await open({ ...options, confirmLabel: "Đóng" }, null);
}

export function DialogHost() {
  const current = useSyncExternalStore(
    subscribe,
    () => pending,
    () => null,
  );
  if (!current) return null;

  const answer = (confirmed: boolean) => {
    current.resolve(confirmed);
    setPending(null);
  };
  const cancel = current.cancelLabel
    ? [{ label: current.cancelLabel, variant: "secondary" as const, onClick: () => answer(false) }]
    : [];

  return (
    <MessagePopup
      title={current.title}
      message={current.message}
      onDismiss={() => answer(false)}
      buttons={[
        ...cancel,
        { label: current.confirmLabel, variant: current.danger ? "danger" : "primary", onClick: () => answer(true) },
      ]}
    />
  );
}
