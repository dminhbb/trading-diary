"use client";

import { useId } from "react";
import { Modal } from "./Modal";

export interface MessageButton {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary" | "danger";
}

interface MessagePopupProps {
  title: string;
  message: string;
  /** Hàng nút trả lời, theo thứ tự trái sang phải; nút đầu tiên được focus khi mở. */
  buttons: MessageButton[];
  /** Gọi khi bấm Escape; nên tương đương với lựa chọn an toàn. */
  onDismiss: () => void;
}

/** Popup thông điệp cần người dùng trả lời bằng hàng nút; không có nút X. */
export function MessagePopup({ title, message, buttons, onDismiss }: MessagePopupProps) {
  const titleId = useId();
  const messageId = useId();

  return (
    <Modal role="alertdialog" labelledBy={titleId} describedBy={messageId} onClose={onDismiss}>
      <div className="p-5">
        <h2 id={titleId} className="text-sm font-bold">
          {title}
        </h2>
        <p id={messageId} className="mt-2">
          {message}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          {buttons.map(({ label, onClick, variant = "primary" }, index) => (
            <button
              key={label}
              type="button"
              data-autofocus={index === 0 || undefined}
              className={`btn btn-${variant}`}
              onClick={onClick}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
