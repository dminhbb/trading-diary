"use client";

import { type ReactNode, useId } from "react";
import { XIcon } from "@phosphor-icons/react";
import { Modal } from "./Modal";

interface ContentPopupProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Hàng nút chức năng ở chân popup, do từng chức năng tự khai báo. Bỏ trống thì không có chân. */
  actions?: ReactNode;
  wide?: boolean;
}

/** Popup nội dung: tiêu đề, nút X, phần nội dung cuộn được và hàng nút chức năng. */
export function ContentPopup({ title, onClose, children, actions, wide }: ContentPopupProps) {
  const titleId = useId();

  return (
    <Modal labelledBy={titleId} onClose={onClose} wide={wide}>
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
        <h2 id={titleId} className="text-sm font-bold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng"
          className="grid size-8 cursor-pointer place-items-center rounded-lg hover:bg-surface-hover pointer-coarse:size-10"
        >
          <XIcon size={16} />
        </button>
      </header>
      <div className="min-h-0 overflow-y-auto p-5">{children}</div>
      {actions && <footer className="flex shrink-0 justify-end gap-2 border-t border-line px-5 py-3">{actions}</footer>}
    </Modal>
  );
}
