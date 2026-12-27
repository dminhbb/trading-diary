"use client";

import { useState } from "react";
import { ContentPopup } from "@/components/ui/ContentPopup";
import type { Credentials } from "./UserFormModal";

export function TemporaryPasswordModal({ credentials, onClose }: { credentials: Credentials; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(credentials.temporaryPassword);
    setCopied(true);
  }

  return (
    <ContentPopup
      title="Mật khẩu tạm"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn-secondary" onClick={copy}>
            {copied ? "Đã sao chép" : "Sao chép"}
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Đóng
          </button>
        </>
      }
    >
      <p>
        Gửi mật khẩu này cho <strong>{credentials.username}</strong>. Nó chỉ hiển thị một lần; user phải đổi ở lần
        đăng nhập kế tiếp.
      </p>
      <p className="mt-3 rounded-lg border border-line bg-elevated p-3 text-center text-base tracking-widest select-all">
        {credentials.temporaryPassword}
      </p>
    </ContentPopup>
  );
}
